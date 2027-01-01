import { shopError } from "@/lib/shop/guard";
import { canAccessStorefrontOrder } from "@/lib/shop/order-access";
import { orderReturnTokenMatches } from "@/lib/shop/order-return";
import { noteUnpaidOrder, paymentStopReason } from "@/lib/shop/payment-incomplete";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as { order_id?: string; t?: string; reason?: string };
    const orderId = String(body.order_id || "").trim();
    if (!orderId) return Response.json({ error: "Order is missing" }, { status: 400 });
    const { data: order } = await supabaseAdmin()
      .from("orders")
      .select("id, email, financial_status")
      .eq("id", orderId)
      .eq("shop_id", shop.id)
      .maybeSingle();
    if (!order) return Response.json({ error: "Order not found" }, { status: 404 });
    const opened = orderReturnTokenMatches(order.id, String(body.t || ""));
    if (!opened && !(await canAccessStorefrontOrder(shop.id, order.email))) {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }
    if (String(order.financial_status || "").toLowerCase() === "paid") return Response.json({ paid: true });
    const reason = paymentStopReason(String(body.reason || ""));
    const result = await noteUnpaidOrder({
      shopId: shop.id,
      orderId: order.id,
      email: String(order.email || ""),
      reason,
    });
    return Response.json({ ok: true, emailed: result.emailed, reason });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
