import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { assertProductCanGoLive, defaultLocationId, productWithVariants } from "@/lib/shop/catalog";
import { nairaToKobo, parseNaira } from "@/lib/shop/money";
import { handleize } from "@/lib/shop/handle";
import { getShop } from "@/lib/shop/shop";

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
    if (body.status === "active") {
      await assertProductCanGoLive(id);
      patch.published_at = new Date().toISOString();
    }
    const { error } = await db.from("products").update(patch).eq("id", id);
    if (error) return shopError(error);
    if (body.price !== undefined || body.sku !== undefined || body.compare_at_price !== undefined || body.supplier_price !== undefined) {
      const variantPatch: Record<string, unknown> = {};
      if (body.price !== undefined) {
        const priceNaira = parseNaira(body.price);
        if (!Number.isFinite(priceNaira) || priceNaira < 0) {
          return shopError({ message: "Enter a price like 30,000" });
        }
        variantPatch.price = nairaToKobo(priceNaira);
      }
      if (body.compare_at_price !== undefined) {
        const compareNaira = body.compare_at_price ? parseNaira(body.compare_at_price) : 0;
        variantPatch.compare_at_price = compareNaira && Number.isFinite(compareNaira) ? nairaToKobo(compareNaira) : null;
      }
      if (body.supplier_price !== undefined) {
        const supplierNaira = body.supplier_price === "" ? 0 : parseNaira(body.supplier_price);
        if (!Number.isFinite(supplierNaira) || supplierNaira < 0) {
          return shopError({ message: "Enter a supplier price like 18,000" });
        }
        variantPatch.cost = nairaToKobo(supplierNaira);
      }
      if (body.sku !== undefined) variantPatch.sku = body.sku;
      await db.from("product_variants").update(variantPatch).eq("product_id", id);
      if (variantPatch.cost !== undefined) {
        const { data: variants } = await db.from("product_variants").select("id").eq("product_id", id);
        const ids = (variants ?? []).map((row) => row.id);
        if (ids.length) await db.from("inventory_items").update({ cost: variantPatch.cost }).in("variant_id", ids);
      }
    }
    if (body.inventory !== undefined) {
      const shop = await getShop();
      const locationId = await defaultLocationId(shop.id);
      const { data: variants } = await db.from("product_variants").select("id").eq("product_id", id);
      for (const variant of variants ?? []) {
        const { data: item } = await db.from("inventory_items").select("id").eq("variant_id", variant.id).maybeSingle();
        let itemId = item?.id as string | undefined;
        if (!itemId) {
          const { data: created } = await db
            .from("inventory_items")
            .insert({ shop_id: shop.id, variant_id: variant.id, tracked: true })
            .select("id")
            .single();
          itemId = created?.id;
        }
        if (!itemId) continue;
        const { data: level } = await db.from("inventory_levels").select("id").eq("inventory_item_id", itemId).maybeSingle();
        if (level) {
          await db.from("inventory_levels").update({ available: Number(body.inventory) }).eq("id", level.id);
        } else if (locationId) {
          await db.from("inventory_levels").insert({
            inventory_item_id: itemId,
            location_id: locationId,
            available: Number(body.inventory),
          });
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
