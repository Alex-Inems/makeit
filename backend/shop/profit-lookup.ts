import { supabaseAdmin } from "@/lib/supabase/admin";
import type { CostLookup } from "./profit";

export async function loadCostLookup(shopId: string): Promise<CostLookup> {
  const { data } = await supabaseAdmin()
    .from("product_variants")
    .select("id, product_id, cost")
    .eq("shop_id", shopId);
  const byVariant = new Map<string, number>();
  const byProduct = new Map<string, number>();
  for (const row of data ?? []) {
    const cost = Number(row.cost || 0);
    if (row.id) byVariant.set(row.id, cost);
    if (row.product_id && !byProduct.has(row.product_id)) byProduct.set(row.product_id, cost);
  }
  return { byVariant, byProduct };
}
