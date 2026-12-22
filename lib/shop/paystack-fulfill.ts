import "server-only";
import { parsePayments } from "@/lib/shop/payments";
import {
  orderIdFromPaystackReference,
  paystackReferencesFromNote,
  paystackVerificationSecret,
  verifyPaystackReference,
} from "@/lib/shop/paystack";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type FulfillResult =
  | { ok: true; already_paid?: boolean; order_id: string; shop_id: string; shop_domain?: string }
  | { ok: false; error: string; status: number };

/** Mark an order paid after a verified Paystack charge (webhook or callback). */
export async function fulfillPaystackReference(
  reference: string,
  hintOrderId?: string,
): Promise<FulfillResult> {
  const ref = reference.trim();
  if (!ref) return { ok: false, error: "Missing payment reference", status: 400 };

  const db = supabaseAdmin();
  let orderId = String(hintOrderId || "").trim() || orderIdFromPaystackReference(ref);

  let order: { id: string; shop_id: string; total_price: number; financial_status: string | null } | null = null;
  if (orderId) {
    const { data } = await db
      .from("orders")
      .select("id, shop_id, total_price, financial_status")
      .eq("id", orderId)
      .maybeSingle();
    order = data;
  }

  const secret = await resolveSecretForOrder(order?.shop_id);
  if (!secret) {
    return { ok: false, error: "Paystack secret key is not configured", status: 503 };
  }

  const verified = await verifyPaystackReference(secret, ref);
  if (!verified.ok) {
    return { ok: false, error: verified.error, status: 400 };
  }

  const metaOrderId = String(verified.metadata?.order_id || "").trim();
  if (metaOrderId && metaOrderId !== orderId) {
    orderId = metaOrderId;
    const { data } = await db
      .from("orders")
      .select("id, shop_id, total_price, financial_status")
      .eq("id", orderId)
      .maybeSingle();
    order = data;
  }

  if (!order) return { ok: false, error: "Order not found for this payment", status: 404 };

  if (String(order.financial_status || "").toLowerCase() === "paid") {
    try {
      const { creditShopBalanceFromOrder } = await import("@/lib/shop/balance");
      await creditShopBalanceFromOrder({
        shopId: order.shop_id,
        orderId: order.id,
        grossKobo: Number(order.total_price || 0),
        paystackReference: verified.reference,
      });
    } catch (error) {
      console.error("[balance] credit on already-paid", error);
    }
    return {
      ok: true,
      already_paid: true,
      order_id: order.id,
      shop_id: order.shop_id,
      shop_domain: await shopDomain(order.shop_id),
    };
  }

  // Re-resolve secret if order shop differs from first attempt (metadata path).
  const shopSecret = await resolveSecretForOrder(order.shop_id);
  if (shopSecret && shopSecret !== secret) {
    const again = await verifyPaystackReference(shopSecret, ref);
    if (!again.ok) return { ok: false, error: again.error, status: 400 };
    if (again.amount !== Number(order.total_price || 0)) {
      return { ok: false, error: "Payment amount does not match this order", status: 400 };
    }
  } else if (verified.amount !== Number(order.total_price || 0)) {
    return { ok: false, error: "Payment amount does not match this order", status: 400 };
  }

  const { markOrderPaid } = await import("@/lib/shop/digital");
  await markOrderPaid(order.shop_id, order.id, `Payment: paystack ${verified.reference}`);
  await db.from("transactions").update({ gateway: "paystack" }).eq("order_id", order.id);

  try {
    const { creditShopBalanceFromOrder } = await import("@/lib/shop/balance");
    await creditShopBalanceFromOrder({
      shopId: order.shop_id,
      orderId: order.id,
      grossKobo: Number(order.total_price || 0),
      paystackReference: verified.reference,
    });
  } catch (error) {
    console.error("[balance] credit after paystack fulfill", error);
  }

  return {
    ok: true,
    order_id: order.id,
    shop_id: order.shop_id,
    shop_domain: await shopDomain(order.shop_id),
  };
}

async function resolveSecretForOrder(shopId?: string) {
  const envSecret = process.env.PAYSTACK_SECRET_KEY?.trim() || "";
  if (!shopId) return envSecret;
  const db = supabaseAdmin();
  const { data } = await db.from("shop_settings").select("payments").eq("shop_id", shopId).maybeSingle();
  const pay = parsePayments(data?.payments);
  return paystackVerificationSecret(pay) || envSecret;
}

export function paystackRefsForOrder(order: { id: string; note?: string | null }) {
  const refs = paystackReferencesFromNote(order.note);
  const primary = `makeit-${order.id}`;
  if (!refs.includes(primary)) refs.push(primary);
  return refs;
}

async function shopDomain(shopId: string) {
  const db = supabaseAdmin();
  const { data } = await db
    .from("shops")
    .select("shop_domain, primary_domain")
    .eq("id", shopId)
    .maybeSingle();
  return String(data?.primary_domain || data?.shop_domain || "").trim() || undefined;
}

/**
 * Catch successful Paystack charges when the shopper closed the browser
 * before callback/webhook updated the order (common on mobile).
 */
export async function reconcileShopPaystackOrders(shopId: string, limit = 25) {
  const db = supabaseAdmin();
  const { data: orders } = await db
    .from("orders")
    .select("id, note")
    .eq("shop_id", shopId)
    .eq("financial_status", "pending")
    .order("created_at", { ascending: false })
    .limit(limit);

  const pending = (orders ?? []).filter((row) => {
    const note = String(row.note || "").toLowerCase();
    return note.includes("paystack") || note.includes("opay") || note.includes("card");
  });

  let fixed = 0;
  for (const order of pending) {
    for (const reference of paystackRefsForOrder(order)) {
      const result = await fulfillPaystackReference(reference, order.id);
      if (result.ok && !result.already_paid) {
        fixed += 1;
        break;
      }
      if (result.ok) break;
    }
  }
  return { checked: pending.length, fixed };
}
