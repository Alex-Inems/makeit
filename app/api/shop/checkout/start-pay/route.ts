import { shopError } from "@/lib/shop/guard";
import { canAccessStorefrontOrder } from "@/lib/shop/order-access";
import { prepareOrderPaystackCharge } from "@/lib/shop/checkout-pay";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";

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

    const prepared = await prepareOrderPaystackCharge({
      shopId: shop.id,
      shopDomain: shop.shop_domain,
      orderId,
    });
    if (!prepared.ok) return Response.json({ error: prepared.error }, { status: prepared.status });
    if (prepared.already_paid) return Response.json({ ok: true, already_paid: true });
    return Response.json({
      ok: true,
      already_paid: false,
      reference: prepared.reference,
      amount: prepared.amount,
      email: prepared.email,
      public_key: prepared.public_key,
      marketplace: prepared.marketplace,
      subaccount: prepared.subaccount,
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
