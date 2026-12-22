import { shopError } from "@/lib/shop/guard";
import { canAccessStorefrontOrder } from "@/lib/shop/order-access";
import { startOrderBachsCheckout } from "@/lib/shop/bachs-checkout";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { shopSlugFromHost, slugFromStorePath } from "@/lib/shop/url";
import { supabaseAdmin } from "@/lib/supabase/admin";

function requestOrigin(request: Request) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const proto = request.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : "";
}

function storePath(request: Request) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  if (shopSlugFromHost(host)) return "";
  const slug =
    request.headers.get("x-makeit-store")?.trim().toLowerCase() ||
    slugFromStorePath(new URL(request.url).pathname) ||
    "";
  return slug ? `/s/${slug}` : "";
}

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

    const started = await startOrderBachsCheckout({
      shopId: shop.id,
      orderId,
      origin: requestOrigin(request),
      storePath: storePath(request),
    });
    if (!started.ok) return Response.json({ error: started.error }, { status: started.status });
    if (started.already_paid) return Response.json({ ok: true, already_paid: true });
    return Response.json({
      ok: true,
      already_paid: false,
      checkout_url: started.checkout_url,
      pending: Boolean("pending" in started && started.pending),
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
