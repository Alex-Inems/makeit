import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { productWithVariants } from "@/lib/shop/catalog";
import { nairaToKobo } from "@/lib/shop/money";
import { handleize } from "@/lib/shop/handle";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { id } = await params;
    const product = await productWithVariants({ id });
    if (!product) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ product });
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
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    for (const key of ["title", "body_html", "vendor", "product_type", "status", "seo_title", "seo_description"] as const) {
      if (body[key] !== undefined) patch[key] = body[key];
    }
    if (body.title) patch.handle = handleize(body.title);
    if (body.tags !== undefined) {
      patch.tags = Array.isArray(body.tags) ? body.tags : String(body.tags).split(",").map((t: string) => t.trim()).filter(Boolean);
    }
    if (body.status === "active") patch.published_at = new Date().toISOString();
    const { error } = await db.from("products").update(patch).eq("id", id);
    if (error) return shopError(error);
    if (body.price !== undefined || body.sku !== undefined || body.compare_at_price !== undefined) {
      const variantPatch: Record<string, unknown> = {};
      if (body.price !== undefined) variantPatch.price = nairaToKobo(Number(body.price));
      if (body.compare_at_price !== undefined) {
        variantPatch.compare_at_price = body.compare_at_price ? nairaToKobo(Number(body.compare_at_price)) : null;
      }
      if (body.sku !== undefined) variantPatch.sku = body.sku;
      await db.from("product_variants").update(variantPatch).eq("product_id", id);
    }
    if (body.inventory !== undefined) {
      const { data: variants } = await db.from("product_variants").select("id").eq("product_id", id);
      for (const variant of variants ?? []) {
        const { data: item } = await db.from("inventory_items").select("id").eq("variant_id", variant.id).maybeSingle();
        if (item) {
          await db.from("inventory_levels").update({ available: Number(body.inventory) }).eq("inventory_item_id", item.id);
        }
      }
    }
    const product = await productWithVariants({ id });
    return Response.json({ product });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const { error } = await supabaseAdmin().from("products").delete().eq("id", id);
  if (error) return shopError(error);
  return Response.json({ ok: true });
}
