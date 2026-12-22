import { shopError } from "@/lib/shop/guard";
import { canAccessStorefrontOrder } from "@/lib/shop/order-access";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Display-only: paid state comes from the webhook, never from this poll. */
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
      .select("id, email, financial_status")
      .eq("id", orderId)
      .eq("shop_id", shop.id)
      .maybeSingle();
    if (!order || !(await canAccessStorefrontOrder(shop.id, order.email))) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const paid = String(order.financial_status || "").toLowerCase() === "paid";
    return Response.json({ ok: true, paid, already_paid: paid });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
