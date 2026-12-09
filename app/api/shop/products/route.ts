import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { createProduct } from "@/lib/shop/catalog";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
import { nairaToKobo } from "@/lib/shop/money";

export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const q = new URL(request.url).searchParams.get("q")?.trim();
    const db = supabaseAdmin();
    let query = db
      .from("products")
      .select("id, title, handle, status, vendor, product_type, tags, updated_at, product_variants(id, price, sku), product_media(src, alt, position)")
      .eq("shop_id", shop.id)
      .order("updated_at", { ascending: false });
    if (q) query = query.or(`title.ilike.%${q}%,handle.ilike.%${q}%,vendor.ilike.%${q}%`);
    const { data, error } = await query.limit(200);
    if (error) {
      if (isMissingRelation(error)) return Response.json({ error: "Commerce tables are missing.", rows: [] }, { status: 503 });
      return shopError(error);
    }
    return Response.json({ rows: data ?? [] });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = await request.json();
    const product = await createProduct({
      title: String(body.title || "").trim() || "Untitled product",
      body_html: body.body_html,
      vendor: body.vendor,
      product_type: body.product_type,
      status: body.status === "archived" ? "archived" : "draft",
      tags: Array.isArray(body.tags) ? body.tags : String(body.tags || "").split(",").map((t: string) => t.trim()).filter(Boolean),
      price: typeof body.price === "number" ? nairaToKobo(body.price) : nairaToKobo(Number(body.price || 0)),
      compare_at_price: body.compare_at_price ? nairaToKobo(Number(body.compare_at_price)) : null,
      sku: body.sku,
      inventory: Number(body.inventory || 0),
      seo_title: body.seo_title,
      seo_description: body.seo_description,
    });
    return Response.json({ product }, { status: 201 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
