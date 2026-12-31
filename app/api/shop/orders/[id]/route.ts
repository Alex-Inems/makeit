import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAccount } from "@/lib/auth/account";
import { unauthorized } from "@/lib/auth/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { defaultLocationId } from "@/lib/shop/catalog";
import { canAccessStorefrontOrder } from "@/lib/shop/order-access";
import { orderReturnTokenMatches } from "@/lib/shop/order-return";
import { getShop, peekStorefrontShop } from "@/lib/shop/shop";
import { saleBreakdown } from "@/lib/shop/payment-breakdown";
import { orderProfit } from "@/lib/shop/profit";
import { loadCostLookup } from "@/lib/shop/profit-lookup";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = await peekStorefrontShop(request);
  const account = await getAccount();
  if (!store && !account) return unauthorized();
  try {
    const shop = store ?? (await getShop());
    const { data, error } = await supabaseAdmin()
      .from("orders")
      .select(
        "*, order_line_items(*), transactions(*), fulfillments(*, fulfillment_line_items(*)), refunds(*), customers(id, email, first_name, last_name, orders_count, total_spent)",
      )
      .eq("id", id)
      .eq("shop_id", shop.id)
      .maybeSingle();
    if (error) return shopError(error);
    if (!data) return Response.json({ error: "Not found" }, { status: 404 });
    const returnToken = new URL(request.url).searchParams.get("t") || "";
    const openedByReturn = orderReturnTokenMatches(String(data.id), returnToken);
    if (store && !openedByReturn && !(await canAccessStorefrontOrder(shop.id, data.email))) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    if (!store) {
      const lookup = await loadCostLookup(shop.id);
      const lines = Array.isArray(data.order_line_items) ? data.order_line_items : [];
      const money = orderProfit(Number(data.total_price || 0), lines, lookup);
      const { data: ledger } = await supabaseAdmin()
        .from("shop_balance_entries")
        .select("amount_fee, amount_net, payout_status")
        .eq("order_id", data.id)
        .maybeSingle();
      const txs = Array.isArray(data.transactions) ? data.transactions : [];
      const paidTx = txs.find((row: { status?: string }) => row.status === "success");
      const payment = saleBreakdown({
        priceKobo: Number(data.total_price || 0),
        ledgerFee: ledger?.amount_fee,
        ledgerNet: ledger ? ledger.amount_net : null,
        payoutStatus: data.bachs_charge_id ? ledger?.payout_status : null,
        customerPaidKobo: Number(paidTx?.amount) || null,
      });
      return Response.json({
        order: {
          ...data,
          profit: money.profit,
          yangaa_fee: payment.recorded ? payment.yangaa : money.fee,
          supplier_cost: money.cost,
          revenue: money.revenue,
          customer_paid: payment.customerPaid,
          processing_fee: payment.processing,
          store_share: payment.share,
          bank_fee: payment.bankFee,
          bank_amount: payment.bank,
          payout_paid: payment.paidOut,
          payment_recorded: payment.recorded,
        },
      });
    }
    return Response.json({ order: data });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await request.json();
    const db = supabaseAdmin();
    const shop = await getShop();
    const { data: owned } = await db.from("orders").select("id").eq("id", id).eq("shop_id", shop.id).maybeSingle();
    if (!owned) return Response.json({ error: "Not found" }, { status: 404 });
    if (body.action === "fulfill") {
      const { data: order } = await db.from("orders").select("*, order_line_items(*)").eq("id", id).single();
      const locationId = await defaultLocationId(shop.id);
      const { data: fulfillment, error } = await db
        .from("fulfillments")
        .insert({
          order_id: id,
          location_id: locationId ?? null,
          tracking_company: body.tracking_company || "DHL",
          tracking_number: body.tracking_number || "",
          status: "success",
        })
        .select("*")
        .single();
      if (error) return shopError(error);
      for (const line of order?.order_line_items ?? []) {
        await db.from("fulfillment_line_items").insert({
          fulfillment_id: fulfillment.id,
          line_item_id: line.id,
          quantity: line.quantity,
        });
      }
      await db.from("orders").update({ fulfillment_status: "fulfilled" }).eq("id", id);
      try {
        const { notifyOrderShipped } = await import("@/lib/shop/notify");
        await notifyOrderShipped(shop, {
          id,
          name: order?.name || "",
          email: order?.email || "",
          tracking_number: body.tracking_number || "",
        });
      } catch (error) {
        console.error("[notify] shipping", error);
      }
    } else if (body.action === "mark_paid") {
      const { markOrderPaid } = await import("@/lib/shop/digital");
      await markOrderPaid(shop.id, id);
    } else if (body.action === "refund") {
      const { refundBachsOrder } = await import("@/lib/shop/bachs-refund");
      const refunded = await refundBachsOrder({ shopId: shop.id, orderId: id, reason: body.reason });
      if (!refunded.ok) return Response.json({ error: refunded.error }, { status: refunded.status });
    } else if (body.action === "cancel") {
      await db
        .from("orders")
        .update({
          status: "cancelled",
          cancelled_at: new Date().toISOString(),
          cancel_reason: body.cancel_reason || "other",
          financial_status: "voided",
        })
        .eq("id", id);
    } else if (body.action === "archive") {
      await db.from("orders").update({ status: "archived", closed_at: new Date().toISOString() }).eq("id", id);
    } else if (body.note !== undefined) {
      await db.from("orders").update({ note: body.note, tags: body.tags }).eq("id", id);
    }
    const { data } = await db
      .from("orders")
      .select("*, order_line_items(*), transactions(*), fulfillments(*), customers(*)")
      .eq("id", id)
      .eq("shop_id", shop.id)
      .single();
    return Response.json({ order: data });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
