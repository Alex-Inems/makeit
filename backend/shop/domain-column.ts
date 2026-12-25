import { supabaseAdmin } from "@/lib/supabase/admin";

export type ShopDomainColumn = "shop_domain" | "myshopify_domain";

let cached: ShopDomainColumn | null = null;

/** Resolves the live shops domain column (supports pre- and post-0008 schemas). */
export async function shopDomainColumn(): Promise<ShopDomainColumn> {
  if (cached) return cached;
  // Prefer modern column without a probe — migrations after 0008 use shop_domain.
  // Probe only when explicitly forced (legacy DBs).
  if (process.env.MAKEIT_LEGACY_SHOP_DOMAIN === "1") {
    const db = supabaseAdmin();
    const modern = await db.from("shops").select("shop_domain").limit(1);
    if (!modern.error) {
      cached = "shop_domain";
      return cached;
    }
    const legacy = await db.from("shops").select("myshopify_domain").limit(1);
    if (!legacy.error) {
      cached = "myshopify_domain";
      return cached;
    }
  }
  cached = "shop_domain";
  return cached;
}

export function clearShopDomainColumnCache() {
  cached = null;
}

export function normalizeShopRow<T extends Record<string, unknown>>(row: T | null | undefined) {
  if (!row) return row;
  const domain = String(row.shop_domain ?? row.myshopify_domain ?? "");
  return { ...row, shop_domain: domain };
}

export function normalizeShopRows<T extends Record<string, unknown>>(rows: T[] | null | undefined) {
  return (rows ?? []).map((row) => normalizeShopRow(row) as T & { shop_domain: string });
}
