import "server-only";
import { parsePayments, publicPay } from "@/lib/shop/payments";
import {
  checkoutPaystackReference,
  lookupPaystackReference,
  paystackVerificationSecret,
} from "@/lib/shop/paystack";
import { fulfillPaystackReference, paystackRefsForOrder } from "@/lib/shop/paystack-fulfill";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function prepareOrderPaystackCharge(input: {
  shopId: string;
  shopDomain: string;
  orderId: string;
}) {
  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("id, email, phone, total_price, financial_status, note, name")
    .eq("id", input.orderId)
    .eq("shop_id", input.shopId)
    .maybeSingle();
  if (!order) return { ok: false as const, status: 404, error: "Order not found" };
  if (String(order.financial_status || "").toLowerCase() === "paid") {
    return { ok: true as const, already_paid: true, order };
  }

  const { data: settings } = await db.from("shop_settings").select("payments").eq("shop_id", input.shopId).maybeSingle();
  const stored = parsePayments(settings?.payments);
  const pay = publicPay(stored);
  if (!pay.paystack_public_key) {
    return { ok: false as const, status: 400, error: "Online payments are not set up for this store yet." };
  }
  if (pay.marketplace && !pay.paystack_subaccount_code) {
    return { ok: false as const, status: 400, error: "This store has not finished linking a payout account." };
  }

  const secret = paystackVerificationSecret(stored);
  if (!secret) {
    return { ok: false as const, status: 503, error: "Paystack secret key is not configured." };
  }

  let usedExisting = false;
  for (const reference of paystackRefsForOrder(order)) {
    const lookup = await lookupPaystackReference(secret, reference);
    if (lookup.ok) {
      const fulfilled = await fulfillPaystackReference(reference, order.id);
      if (fulfilled.ok) return { ok: true as const, already_paid: true, order };
    }
    if (lookup.found) usedExisting = true;
  }

  const reference = checkoutPaystackReference(order.id, usedExisting);
  const note = `Payment: paystack ${reference}`;
  await db.from("orders").update({ note }).eq("id", order.id).eq("shop_id", input.shopId);

  const email =
    String(order.email || "").trim() ||
    `${String(order.phone || "").replace(/\D/g, "")}@orders.${input.shopDomain}`.toLowerCase();

  return {
    ok: true as const,
    already_paid: false,
    order,
    reference,
    amount: Number(order.total_price || 0),
    email,
    public_key: pay.paystack_public_key,
    marketplace: pay.marketplace,
    subaccount: pay.paystack_subaccount_code,
  };
}

export async function confirmOrderPaystackCharge(input: { shopId: string; orderId: string }) {
  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("id, note, financial_status")
    .eq("id", input.orderId)
    .eq("shop_id", input.shopId)
    .maybeSingle();
  if (!order) return { ok: false as const, status: 404, error: "Order not found" };
  if (String(order.financial_status || "").toLowerCase() === "paid") {
    return { ok: true as const, paid: true, already_paid: true };
  }
  for (const reference of paystackRefsForOrder(order)) {
    const result = await fulfillPaystackReference(reference, order.id);
    if (result.ok) return { ok: true as const, paid: true, already_paid: Boolean(result.already_paid) };
  }
  return { ok: true as const, paid: false };
}
