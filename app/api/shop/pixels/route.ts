import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError } from "@/lib/shop/guard";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { trackMetaPurchase } from "@/lib/shop/meta-capi";

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as { order_id?: string; fbp?: string; fbc?: string; source_url?: string };
    const orderId = String(body.order_id || "").trim();
    if (!orderId) return Response.json({ error: "Order is missing" }, { status: 400 });
    const { data: order } = await supabaseAdmin()
      .from("orders")
      .select("id, shop_id, financial_status, email, phone, total_price, currency")
      .eq("id", orderId)
      .maybeSingle();
    if (!order || order.shop_id !== shop.id) return Response.json({ error: "Order not found" }, { status: 404 });
    if (String(order.financial_status || "").toLowerCase() !== "paid") return Response.json({ ok: false });
    const forwarded = request.headers.get("x-forwarded-for") || "";
    await trackMetaPurchase({
      shopId: shop.id,
      orderId: order.id,
      email: order.email,
      phone: order.phone,
      totalKobo: order.total_price,
      currency: order.currency,
      sourceUrl: String(body.source_url || ""),
      ip: forwarded.split(",")[0]?.trim() || "",
      userAgent: request.headers.get("user-agent") || "",
      fbp: String(body.fbp || ""),
      fbc: String(body.fbc || ""),
    });
    return Response.json({ ok: true });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
