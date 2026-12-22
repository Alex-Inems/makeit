import { shopError } from "@/lib/shop/guard";
import { canAccessStorefrontOrder } from "@/lib/shop/order-access";
import { confirmOrderPaystackCharge } from "@/lib/shop/checkout-pay";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Shopper-side backup when the Paystack popup closed before webhook/callback. */
export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as { order_id?: string };
    const orderId = String(body.order_id || "").trim();
    if (!orderId) return Response.json({ error: "Order is required" }, { status: 400 });

    const db = supabaseAdmin();
    const { data: order } = await db
      .from("orders")
      .select("id, email")
      .eq("id", orderId)
      .eq("shop_id", shop.id)
      .maybeSingle();
    if (!order || !(await canAccessStorefrontOrder(shop.id, order.email))) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const result = await confirmOrderPaystackCharge({ shopId: shop.id, orderId });
    if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
    return Response.json({ ok: true, paid: result.paid, already_paid: result.already_paid || false });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
