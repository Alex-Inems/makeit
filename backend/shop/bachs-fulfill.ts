import "server-only";
import { retrieveBachsCheckout } from "@/lib/shop/bachs-checkout";
import { shouldSkipLatePaidOverwrite } from "@/lib/shop/bachs-events";
import { amountsMatch, bachsAmountToKobo } from "@/lib/shop/bachs-money";
import { markOrderPaid } from "@/lib/shop/digital";
import { supabaseAdmin } from "@/lib/supabase/admin";

function checkoutPaid(session: { status?: string; payment_status?: string | null }) {
  const status = String(session.status || "").toLowerCase();
  const payment = String(session.payment_status || "").toLowerCase();
  return status === "completed" && (payment === "succeeded" || payment === "paid" || payment === "");
}

export async function fulfillBachsCheckout(input: {
  checkoutId?: string | null;
  orderId?: string | null;
  chargeId?: string | null;
  amount?: string | null;
  currency?: string | null;
}) {
  const db = supabaseAdmin();
  const checkoutId = String(input.checkoutId || "").trim();
  let orderId = String(input.orderId || "").trim();

  let order:
    | {
        id: string;
        shop_id: string;
        total_price: number;
        currency: string;
        financial_status: string;
        email?: string | null;
        bachs_checkout_id: string | null;
        bachs_charge_id: string | null;
      }
    | null = null;

  if (orderId) {
    const { data } = await db
      .from("orders")
      .select("id, shop_id, total_price, currency, financial_status, email, bachs_checkout_id, bachs_charge_id")
      .eq("id", orderId)
      .maybeSingle();
    order = data;
  }
  if (!order && checkoutId) {
    const { data } = await db
      .from("orders")
      .select("id, shop_id, total_price, currency, financial_status, email, bachs_checkout_id, bachs_charge_id")
      .eq("bachs_checkout_id", checkoutId)
      .maybeSingle();
    order = data;
    orderId = String(data?.id || "");
  }
  // Unmatched collections (sandbox triggers, virtual-account deposits) are not ours to fulfil.
  // Retry only when a matching order exists but checkout is not ready yet.
  if (!order) return { ok: false as const, status: 404, error: "Order not found", retry: false };
  if (shouldSkipLatePaidOverwrite(order.financial_status)) {
    return {
      ok: true as const,
      already_paid: false,
      order_id: order.id,
      shop_id: order.shop_id,
      charge_id: String(order.bachs_charge_id || ""),
      amount_kobo: Number(order.total_price || 0),
    };
  }

  const sessionId = checkoutId || String(order.bachs_checkout_id || "").trim();
  if (!sessionId) return { ok: false as const, status: 409, error: "Checkout is missing", retry: true };

  const session = await retrieveBachsCheckout(sessionId);
  if (String(session.status || "").toLowerCase() !== "completed") {
    return { ok: false as const, status: 409, error: "Checkout is not completed yet", retry: true };
  }
  if (!checkoutPaid(session) && String(session.payment_status || "").toLowerCase() !== "succeeded") {
    return { ok: false as const, status: 409, error: "Checkout is not paid", retry: true };
  }

  const expected = Number(order.total_price || 0);
  const amount = session.amount || input.amount || "";
  const currency = session.currency || input.currency || order.currency || "NGN";
  if (!amountsMatch(expected, amount, currency)) {
    return { ok: false as const, status: 400, error: "Payment amount does not match this order", retry: false };
  }

  const chargeId =
    String(input.chargeId || "").trim() ||
    String(session.charge?.id || session.charge?.payment_id || order.bachs_charge_id || "").trim();

  const alreadyPaid = String(order.financial_status || "").toLowerCase() === "paid";
  if (!alreadyPaid) {
    await markOrderPaid(order.shop_id, order.id, `Payment: bachs ${sessionId}`);
    void import("@/backend/shop/integrations")
      .then(({ runPaidIntegrations }) =>
        runPaidIntegrations({
          shopId: order.shop_id,
          orderId: order.id,
          email: order.email,
          totalKobo: Number(order.total_price || 0),
          currency: String(order.currency || currency || "NGN"),
        }),
      )
      .catch(() => undefined);
    try {
      const { data: buyer } = await db.from("orders").select("email").eq("id", order.id).maybeSingle();
      const email = String(buyer?.email || "").trim();
      if (email) {
        const { runShopAutomations } = await import("@/backend/mail/triggers");
        const { processEmailQueue } = await import("@/backend/mail/queue");
        await runShopAutomations({
          shopId: order.shop_id,
          trigger: "order_paid",
          to: email,
          dedupeKey: `order:${order.id}`,
        });
        await processEmailQueue(5);
      }
    } catch {
      /* Payment stays recorded when the receipt email cannot be queued. */
    }
  }

  await db
    .from("orders")
    .update({
      bachs_checkout_id: sessionId,
      bachs_charge_id: chargeId || order.bachs_charge_id,
    })
    .eq("id", order.id);

  const charged = bachsAmountToKobo(session.charge?.amount || session.amount || amount);
  await db
    .from("transactions")
    .update({ gateway: "bachs", status: "success", amount: charged || Number(order.total_price || 0) })
    .eq("order_id", order.id);

  return {
    ok: true as const,
    already_paid: alreadyPaid,
    order_id: order.id,
    shop_id: order.shop_id,
    charge_id: chargeId,
    amount_kobo: bachsAmountToKobo(amount),
  };
}

export async function reconcileShopBachsOrders(shopId: string, limit = 25) {
  const db = supabaseAdmin();
  const { data: orders } = await db
    .from("orders")
    .select("id, bachs_checkout_id, note")
    .eq("shop_id", shopId)
    .eq("financial_status", "pending")
    .order("created_at", { ascending: false })
    .limit(limit);

  const pending = (orders ?? []).filter((row) => String(row.bachs_checkout_id || "").trim());
  let fixed = 0;
  for (const order of pending) {
    try {
      const result = await fulfillBachsCheckout({ checkoutId: order.bachs_checkout_id, orderId: order.id });
      if (result.ok && !result.already_paid) fixed += 1;
    } catch {
      /* webhook remains source of truth; skip this pass */
    }
  }
  return { checked: pending.length, fixed };
}
