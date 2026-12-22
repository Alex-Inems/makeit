import "server-only";
import { connectReady, loadShopConnect } from "@/lib/shop/bachs-accounts";
import {
  BachsApiError,
  bachsRequest,
  isPublicCheckoutOrigin,
  marketplaceBachsReady,
  persistIdempotencyKey,
  publicAppOrigin,
} from "@/lib/shop/bachs";
import { marketplaceSplit } from "@/lib/shop/bachs-money";
import { platformFeePercent } from "@/lib/shop/platform-fee";
import { isOnlineCheckoutMethod, normalizeMethod, parsePayments, publicPay } from "@/lib/shop/payments";
import { supabaseAdmin } from "@/lib/supabase/admin";

type CheckoutSession = {
  checkout_id?: string;
  checkout_url?: string;
  status?: string;
  payment_status?: string | null;
  amount?: string;
  currency?: string;
  reference?: string | null;
  destination_amount?: string | null;
  charge?: { id?: string; payment_id?: string; status?: string; amount?: string; currency?: string } | null;
};

export async function retrieveBachsCheckout(checkoutId: string) {
  return bachsRequest<CheckoutSession>({
    method: "GET",
    path: `/v1/checkout-sessions/${encodeURIComponent(checkoutId)}`,
  });
}

function checkoutUrls(origin: string, orderId: string, shopPath: string) {
  if (!isPublicCheckoutOrigin(origin)) return {};
  const base = origin.replace(/\/$/, "");
  const prefix = shopPath && shopPath !== "/" ? shopPath.replace(/\/$/, "") : "";
  return {
    success_url: `${base}${prefix}/checkout/confirmation?order=${encodeURIComponent(orderId)}`,
    cancel_url: `${base}${prefix}/checkout/confirmation?order=${encodeURIComponent(orderId)}`,
  };
}

export async function startOrderBachsCheckout(input: {
  shopId: string;
  orderId: string;
  origin?: string;
  storePath?: string;
}) {
  const db = supabaseAdmin();
  const { data: order, error: orderError } = await db
    .from("orders")
    .select(
      "id, email, phone, total_price, financial_status, note, name, currency, bachs_checkout_id, bachs_reference, bachs_checkout_idempotency_key",
    )
    .eq("id", input.orderId)
    .eq("shop_id", input.shopId)
    .maybeSingle();
  if (orderError && /bachs_|schema cache|column/i.test(orderError.message || "")) {
    return { ok: false as const, status: 503, error: "Apply migration 0016_bachs_connect.sql before taking online payments." };
  }
  if (!order) return { ok: false as const, status: 404, error: "Order not found" };
  if (String(order.financial_status || "").toLowerCase() === "paid") {
    return { ok: true as const, already_paid: true, checkout_url: "", order };
  }

  if (!marketplaceBachsReady()) {
    return { ok: false as const, status: 503, error: "Online payments are not configured yet." };
  }

  const connect = await loadShopConnect(input.shopId);
  const { data: settings } = await db.from("shop_settings").select("payments").eq("shop_id", input.shopId).maybeSingle();
  const pay = publicPay(parsePayments(settings?.payments), connect);
  if (!connectReady(connect) || !pay.marketplace) {
    return { ok: false as const, status: 400, error: "This store has not finished linking a payout account." };
  }

  const existingId = String(order.bachs_checkout_id || "").trim();
  if (existingId) {
    try {
      const existing = await retrieveBachsCheckout(existingId);
      if (String(existing.status || "") === "open" && existing.checkout_url) {
        return { ok: true as const, already_paid: false, checkout_url: existing.checkout_url, order };
      }
      if (String(existing.status || "") === "completed") {
        return { ok: true as const, already_paid: false, checkout_url: "", pending: true, order };
      }
    } catch (error) {
      if (error instanceof BachsApiError && error.outcomeUnknown) {
        return { ok: false as const, status: 503, error: "Could not confirm the previous checkout. Try again." };
      }
    }
  }

  const split = marketplaceSplit(Number(order.total_price || 0), platformFeePercent());
  if (!split.ok) {
    return { ok: false as const, status: 400, error: "This order total cannot be split for payout." };
  }

  const attempt = existingId ? `retry-${Date.now()}` : "1";
  const reference = String(order.bachs_reference || "").trim() || (existingId ? `${order.id}-${attempt}` : order.id);
  const idempotencyKey = await persistIdempotencyKey(
    "checkout",
    `${order.id}:${reference}`,
    `checkout-${order.id}-${reference}`,
  );

  const origin = (input.origin || publicAppOrigin()).replace(/\/$/, "");
  const urls = checkoutUrls(origin, order.id, input.storePath || "");
  const email = String(order.email || "").trim();

  try {
    const created = await bachsRequest<CheckoutSession>({
      method: "POST",
      path: "/v1/checkout-sessions",
      idempotencyKey,
      body: {
        pricing: { currency: "NGN", amount: split.gross },
        transfer_data: {
          destination: connect.accountId,
          amount: split.seller,
        },
        reference,
        customer: email ? { email } : undefined,
        metadata: { order_id: order.id, shop_id: input.shopId },
        ...urls,
      },
    });

    const checkoutId = String(created.checkout_id || "").trim();
    const checkoutUrl = String(created.checkout_url || "").trim();
    if (!checkoutId || !checkoutUrl) {
      return { ok: false as const, status: 502, error: "Bachs did not return a checkout URL." };
    }

    await db
      .from("orders")
      .update({
        bachs_checkout_id: checkoutId,
        bachs_reference: reference,
        bachs_destination_amount: split.sellerKobo,
        bachs_checkout_idempotency_key: idempotencyKey,
        note: `Payment: bachs ${checkoutId}`,
      })
      .eq("id", order.id)
      .eq("shop_id", input.shopId);

    await db.from("transactions").update({ gateway: "bachs" }).eq("order_id", order.id);

    return { ok: true as const, already_paid: false, checkout_url: checkoutUrl, order };
  } catch (error) {
    const message = error instanceof BachsApiError ? error.message : "Could not start online payment.";
    const unknown = error instanceof BachsApiError && error.outcomeUnknown;
    return {
      ok: false as const,
      status: unknown ? 503 : 400,
      error: unknown ? "Payment start is still confirming. Try again in a moment." : message,
    };
  }
}

export function orderLooksOnline(order: { note?: string | null; transactions?: Array<{ gateway?: string | null }> | null }) {
  const gateway = normalizeMethod(String(order.transactions?.[0]?.gateway || ""));
  if (gateway && isOnlineCheckoutMethod(gateway)) return true;
  const note = String(order.note || "").toLowerCase();
  return /\bbachs\b|\bpaystack\b|\bcard\b|\bopay\b/.test(note);
}
