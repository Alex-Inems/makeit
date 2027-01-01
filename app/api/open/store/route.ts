import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const header = request.headers.get("authorization") || "";
  const key = header.replace(/^Bearer\s+/i, "").trim();
  if (!key.startsWith("yangaa_")) return Response.json({ error: "Use the store API key." }, { status: 401 });
  const db = supabaseAdmin();
  const { data: settings } = await db.from("shop_settings").select("shop_id, brand").eq("brand->integrations->api-key->>key", key).maybeSingle();
  const shopId = String(settings?.shop_id || "");
  if (!shopId) return Response.json({ error: "That API key is not connected." }, { status: 401 });
  const [{ data: shop }, products] = await Promise.all([
    db.from("shops").select("name, currency, shop_domain").eq("id", shopId).maybeSingle(),
    db.from("products").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("status", "active"),
  ]);
  return Response.json({
    name: shop?.name || "",
    currency: shop?.currency || "NGN",
    domain: shop?.shop_domain || "",
    product_count: products.count || 0,
  });
}
