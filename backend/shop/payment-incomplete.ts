import "server-only";

import { enqueueEmail, processEmailQueue } from "@/backend/mail/queue";
import { mailDocument } from "@/backend/mail/document";
import { storeFromAddress } from "@/backend/mail/ses";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const PAYMENT_STOP_REASONS = [
  "I closed the payment page",
  "The payment was declined",
  "I did not have enough money",
  "The details were wrong",
  "I will pay later",
  "Something else went wrong",
] as const;

export function paymentStopReason(value: string) {
  const reason = value.trim();
  return (PAYMENT_STOP_REASONS as readonly string[]).includes(reason) ? reason : "";
}

export async function noteUnpaidOrder(input: { shopId: string; orderId: string; email: string; reason?: string }) {
  const db = supabaseAdmin();
  const email = input.email.trim();
  const reason = paymentStopReason(input.reason || "");
  if (reason) {
    const { data: order } = await db.from("orders").select("note_attributes").eq("id", input.orderId).eq("shop_id", input.shopId).maybeSingle();
    const current = Array.isArray(order?.note_attributes) ? order.note_attributes : [];
    const next = current.filter((item) => !item || typeof item !== "object" || (item as { name?: string }).name !== "payment_stopped_reason");
    next.push({ name: "payment_stopped_reason", value: reason });
    await db.from("orders").update({ note_attributes: next }).eq("id", input.orderId).eq("shop_id", input.shopId);
  }
  if (!email) return { emailed: false as const };
  const { data: shop } = await db.from("shops").select("id, name, shop_domain, email").eq("id", input.shopId).maybeSingle();
  if (!shop) return { emailed: false as const };
  const shopName = String(shop.name || "the store");
  const doc = mailDocument("Your payment did not finish", [
    `Your payment at ${shopName} did not finish, so there is no receipt.`,
    reason ? `You told us: ${reason}.` : "What happened? Reply to this email and tell us, or go back to the store and pay when you are ready.",
    "Nothing has been taken until the payment page says it is complete.",
  ]);
  const queued = await enqueueEmail({
    shopId: input.shopId,
    kind: "payment_incomplete",
    dedupeKey: `payment-incomplete:${input.orderId}`,
    to: email,
    from: storeFromAddress({ name: shopName, shop_domain: String(shop.shop_domain || "store") }),
    replyTo: shop.email,
    subject: `What happened with your payment at ${shopName}?`,
    html: doc.html,
    text: doc.text,
  });
  if (queued.queued) await processEmailQueue(3);
  return { emailed: Boolean(queued.queued) };
}
