import "server-only";
import { loadShopConnect } from "@/lib/shop/bachs-accounts";
import { BachsApiError, bachsRequest, persistIdempotencyKey } from "@/lib/shop/bachs";
import { koboToBachsAmount } from "@/lib/shop/bachs-money";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function refundBachsOrder(input: { shopId: string; orderId: string; reason?: string }) {
  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("id, shop_id, total_price, financial_status, bachs_charge_id, bachs_destination_amount, name")
    .eq("id", input.orderId)
    .eq("shop_id", input.shopId)
    .maybeSingle();
  if (!order) return { ok: false as const, status: 404, error: "Order not found" };
  if (String(order.financial_status || "").toLowerCase() === "refunded") {
    return { ok: true as const, already_refunded: true };
  }
  if (String(order.financial_status || "").toLowerCase() !== "paid") {
    return { ok: false as const, status: 400, error: "Only a paid order can be refunded." };
  }
  const chargeId = String(order.bachs_charge_id || "").trim();
  if (!chargeId) return { ok: false as const, status: 400, error: "This order has no Bachs charge to refund." };

  const connect = await loadShopConnect(input.shopId);
  const sellerKobo = Number(order.bachs_destination_amount || 0);
  const { data: ledger } = await db
    .from("shop_balance_entries")
    .select("id, status, payout_status, amount_net")
    .eq("shop_id", input.shopId)
    .eq("order_id", input.orderId)
    .maybeSingle();

  const stillInSellerBalance = ledger && String(ledger.payout_status || "") !== "paid";
  if (connect.accountId && sellerKobo > 0 && stillInSellerBalance) {
    const takebackKey = await persistIdempotencyKey("refund-takeback", order.id, `refund-takeback-${order.id}`);
    try {
      await bachsRequest({
        method: "POST",
        path: "/v1/transfers",
        accountId: connect.accountId,
        idempotencyKey: takebackKey,
        body: {
          destination: "self",
          amount: koboToBachsAmount(sellerKobo),
          currency: "NGN",
          description: `Refund of ${order.name || order.id}`,
        },
      });
    } catch (error) {
      if (!(error instanceof BachsApiError) || error.statusCode !== 400) {
        const message = error instanceof Error ? error.message : "Could not take the seller share back.";
        return { ok: false as const, status: 400, error: message };
      }
    }
  }

  const refundKey = await persistIdempotencyKey("refund", order.id, `refund-${order.id}`);
  try {
    const refund = await bachsRequest<{ refund_id?: string; status?: string }>({
      method: "POST",
      path: "/v1/refunds",
      idempotencyKey: refundKey,
      body: {
        charge_id: chargeId,
        reference: `REFUND-${order.id}`,
        reason: input.reason || "Merchant refund",
      },
    });

    await db.from("refunds").insert({
      order_id: order.id,
      note: `Bachs refund ${refund.refund_id || ""}`.trim(),
      restock: false,
    });
    await db.from("orders").update({ financial_status: "refunded" }).eq("id", order.id);
    if (ledger?.id) {
      await db
        .from("shop_balance_entries")
        .update({ status: "reversed", updated_at: new Date().toISOString(), note: "Refunded" })
        .eq("id", ledger.id);
    }
    return { ok: true as const, already_refunded: false, refund_id: refund.refund_id || "" };
  } catch (error) {
    const message = error instanceof BachsApiError ? error.message : "Could not refund this payment.";
    return { ok: false as const, status: 400, error: message };
  }
}
