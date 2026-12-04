import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop } from "@/lib/shop/shop";

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const { data, error } = await supabaseAdmin()
      .from("inventory_items")
      .select(
        "id, sku, tracked, cost, variant_id, product_variants(id, title, sku, price, products(id, title, handle)), inventory_levels(id, available, incoming, committed, location_id, locations(name))",
      )
      .eq("shop_id", shop.id);
    if (error) return shopError(error);
    return Response.json({ rows: data ?? [] });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await request.json();
  const { error } = await supabaseAdmin()
    .from("inventory_levels")
    .update({ available: Number(body.available) })
    .eq("id", body.level_id);
  if (error) return shopError(error);
  return Response.json({ ok: true });
}
