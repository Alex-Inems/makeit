import { shopError } from "@/lib/shop/guard";
import { canAccessStorefrontOrder } from "@/lib/shop/order-access";
import { fulfillPaystackReference } from "@/lib/shop/paystack-fulfill";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = (await request.json()) as { order_id?: string; reference?: string };
    const orderId = String(body.order_id || "").trim();
    const reference = String(body.reference || "").trim();
    if (!orderId) return Response.json({ error: "Order is required" }, { status: 400 });
    if (!reference) return Response.json({ error: "Payment reference is required" }, { status: 400 });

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

    if (String(order.financial_status || "").toLowerCase() === "paid") {
      return Response.json({ ok: true, already_paid: true });
    }

    const fulfilled = await fulfillPaystackReference(reference, orderId);
    if (!fulfilled.ok) {
      return Response.json({ error: fulfilled.error }, { status: fulfilled.status });
    }
    if (fulfilled.order_id !== orderId || fulfilled.shop_id !== shop.id) {
      return Response.json({ error: "Payment does not match this order." }, { status: 400 });
    }
    return Response.json({ ok: true, already_paid: fulfilled.already_paid || false });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
