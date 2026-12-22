import "server-only";
import { markPayoutDestinationApproved } from "@/lib/shop/bachs-accounts";
import { webhookAlreadyProcessed } from "@/lib/shop/bachs-events";
import { fulfillBachsCheckout } from "@/lib/shop/bachs-fulfill";
import { bachsAmountToKobo } from "@/lib/shop/bachs-money";
import { creditShopBalanceFromBachsTransfer, markShopPayoutStatus } from "@/lib/shop/balance";
import { isMissingRelation } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

type BachsEvent = {
  id?: string;
  type?: string;
  created_at?: string;
  account?: string;
  organization_id?: string;
  data?: Record<string, unknown>;
};

function dataOf(event: BachsEvent) {
  return event.data && typeof event.data === "object" ? event.data : {};
}

async function rememberEvent(event: BachsEvent) {
  const db = supabaseAdmin();
  const id = String(event.id || "").trim();
  if (!id) return { duplicate: false, processed: false };
  const { data: existing } = await db.from("bachs_webhook_events").select("id, status").eq("id", id).maybeSingle();
  if (webhookAlreadyProcessed(existing?.status)) return { duplicate: true, processed: true };
  if (!existing) {
    const { error } = await db.from("bachs_webhook_events").insert({
      id,
      event_type: String(event.type || ""),
      account_id: String(event.account || event.organization_id || "") || null,
      created_at: event.created_at || new Date().toISOString(),
      status: "received",
    });
    if (error && /duplicate|unique/i.test(error.message || "")) {
      const { data: again } = await db.from("bachs_webhook_events").select("status").eq("id", id).maybeSingle();
      if (webhookAlreadyProcessed(again?.status)) return { duplicate: true, processed: true };
    } else if (error && !(isMissingRelation(error) || /bachs_webhook/i.test(error.message || ""))) {
      throw new Error(error.message);
    }
  }
  return { duplicate: Boolean(existing), processed: false };
}

async function markEvent(id: string, status: "processed" | "failed", error?: string) {
  if (!id) return;
  await supabaseAdmin()
    .from("bachs_webhook_events")
    .update({
      status,
      processed_at: status === "processed" ? new Date().toISOString() : null,
      error: error || null,
    })
    .eq("id", id);
}

export async function handleBachsEvent(event: BachsEvent) {
  const id = String(event.id || "").trim();
  const type = String(event.type || "");
  const data = dataOf(event);
  const remembered = await rememberEvent(event);
  if (remembered.processed) return { ok: true as const, duplicate: true };

  try {
    if (type === "checkout.completed") {
      const paymentStatus = String(data.payment_status || "").toLowerCase();
      if (paymentStatus === "paid" || paymentStatus === "succeeded") {
        const charge = data.charge && typeof data.charge === "object" ? (data.charge as Record<string, unknown>) : {};
        const metadata = data.metadata && typeof data.metadata === "object" ? (data.metadata as Record<string, unknown>) : {};
        const result = await fulfillBachsCheckout({
          checkoutId: String(data.checkout_id || ""),
          orderId: String(metadata.order_id || data.reference || ""),
          chargeId: String(charge.id || ""),
          amount: String(data.amount || ""),
          currency: String(data.currency || ""),
        });
        if (!result.ok && result.retry) throw new Error(result.error);
      }
    } else if (type === "collection.succeeded") {
      const checkoutId = String(data.checkout_id || "").trim();
      if (checkoutId) {
        const metadata = data.metadata && typeof data.metadata === "object" ? (data.metadata as Record<string, unknown>) : {};
        const result = await fulfillBachsCheckout({
          checkoutId,
          orderId: String(metadata.order_id || data.reference || ""),
          chargeId: String(data.charge_id || ""),
          amount: String(data.amount || ""),
          currency: String(data.currency || ""),
        });
        if (!result.ok && result.retry) throw new Error(result.error);
      }
    } else if (type === "transfer.created" && String(data.kind || "") === "payout") {
      await creditShopBalanceFromBachsTransfer({
        chargeId: String(data.source_charge_id || ""),
        transferId: String(data.transfer_id || ""),
        destinationAccountId: String(data.destination || event.account || ""),
        amount: String(data.amount || ""),
      });
    } else if (type === "payout_destination.approved") {
      const accountId = String(event.account || event.organization_id || "").trim();
      if (accountId && data.is_usable !== false) await markPayoutDestinationApproved(accountId);
    } else if (type === "payout.paid" || type === "payout.failed") {
      const payoutId = String(data.withdrawal_id || data.id || "").trim();
      if (type === "payout.failed" && payoutId) {
        const { data: existingPayout } = await supabaseAdmin()
          .from("bachs_payouts")
          .select("status")
          .eq("id", payoutId)
          .maybeSingle();
        if (String(existingPayout?.status || "") === "paid") {
          await markEvent(id, "processed");
          return { ok: true as const, duplicate: false };
        }
      }
      await markShopPayoutStatus({
        accountId: String(event.account || event.organization_id || ""),
        payoutId,
        status: type === "payout.paid" ? "paid" : "failed",
        amount: String(data.amount || ""),
        currency: String(data.currency || "NGN"),
      });
    } else if (type === "refund.paid") {
      const chargeId = String(data.charge_id || "").trim();
      if (chargeId) {
        const db = supabaseAdmin();
        const { data: order } = await db.from("orders").select("id, shop_id").eq("bachs_charge_id", chargeId).maybeSingle();
        if (order) {
          await db.from("orders").update({ financial_status: "refunded" }).eq("id", order.id);
          await db
            .from("shop_balance_entries")
            .update({ status: "reversed", updated_at: new Date().toISOString() })
            .eq("shop_id", order.shop_id)
            .eq("order_id", order.id);
        }
      }
    } else if (type.startsWith("dispute.")) {
      const chargeId = String(data.charge_id || data.charge || "").trim();
      if (chargeId) {
        const db = supabaseAdmin();
        const { data: order } = await db.from("orders").select("id, tags").eq("bachs_charge_id", chargeId).maybeSingle();
        if (order) {
          const tags = Array.isArray(order.tags) ? order.tags.map(String) : [];
          if (!tags.includes("bachs-dispute")) tags.push("bachs-dispute");
          await db.from("orders").update({ tags }).eq("id", order.id);
        }
      }
    }

    await markEvent(id, "processed");
    return { ok: true as const, duplicate: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook handling failed";
    await markEvent(id, "failed", message);
    throw error;
  }
}

export function transferAmountKobo(amount: string) {
  return bachsAmountToKobo(amount);
}
