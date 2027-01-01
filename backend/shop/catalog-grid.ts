import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { customerProductPrices } from "@/lib/shop/price-fees";
import { listableProducts } from "@/lib/storefront/model";
import { GRID_PAGE, catalogPageRange, catalogSearch, pageFromRows, type GridSort } from "./catalog-page";

type ShopDb = ReturnType<typeof supabaseAdmin>;

const GRID_COLUMNS =
  "id, handle, title, body_html, product_type, tags, is_digital, created_at, product_variants(id, title, price, compare_at_price, position, option1, option2, option3), product_options(name, position, product_option_values(value, position)), product_media!inner(id, src, alt, position, media_type)";

export async function listStoreProducts(
  db: ShopDb,
  shopId: string,
  options: { sort?: GridSort; offset?: number; q?: string; collection?: string | null },
) {
  const term = catalogSearch(options.q);
  let collectionId = "";
  if (options.collection && options.collection !== "all") {
    const { data: collection } = await db
      .from("collections")
      .select("id")
      .eq("shop_id", shopId)
      .eq("handle", options.collection)
      .maybeSingle();
    if (!collection?.id) return { products: [], hasMore: false };
    collectionId = collection.id;
  }

  const select = collectionId ? `${GRID_COLUMNS}, collection_products!inner(collection_id)` : GRID_COLUMNS;
  let query = db.from("products").select(select).eq("shop_id", shopId).eq("status", "active");
  if (collectionId) query = query.eq("collection_products.collection_id", collectionId);
  if (term) query = query.or(`title.ilike.%${term}%,body_html.ilike.%${term}%`);

  const sort = options.sort || "newest";
  if (sort === "name") query = query.order("title", { ascending: true });
  else if (sort === "price-asc" || sort === "price-desc") {
    query = query.order("price", { foreignTable: "product_variants", ascending: sort === "price-asc" });
  } else query = query.order("created_at", { ascending: false });

  const { from, to } = catalogPageRange(options.offset ?? 0, GRID_PAGE);
  const { data, error } = await query.range(from, to);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const seen = new Set<string>();
  const unique = rows.filter((row) => {
    const id = String((row as { id?: string }).id || "");
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const page = pageFromRows(listableProducts((unique as Array<{ product_media?: Array<{ src?: string | null }> | null }>) ?? []));
  const products = page.items.map((product) => customerProductPrices(product));
  const counts = await salesCounts(db, shopId, products.map((product) => product.id).filter((id): id is string => Boolean(id)));
  return {
    products: products.map((product) => ({ ...product, sales_count: product.id ? counts.get(product.id) || 0 : 0 })),
    hasMore: page.hasMore,
  };
}

async function salesCounts(db: ShopDb, shopId: string, productIds: string[]) {
  const counts = new Map<string, number>();
  if (!productIds.length) return counts;
  const { data: orders, error } = await db.from("orders").select("id").eq("shop_id", shopId).eq("financial_status", "paid");
  if (error || !orders?.length) return counts;
  const orderIds = orders.map((order) => order.id).filter(Boolean);
  const { data: lines } = await db.from("order_line_items").select("product_id, quantity").in("order_id", orderIds).in("product_id", productIds);
  for (const line of lines ?? []) {
    const id = String(line.product_id || "");
    if (!id) continue;
    counts.set(id, (counts.get(id) || 0) + Number(line.quantity || 0));
  }
  return counts;
}
