import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { handleize } from "./handle";
import { formatMoney } from "./money";
import { customerProductPrices } from "./price-fees";
import { shopSlug, storefrontPath } from "./url";

export type MarketProduct = {
  id: string;
  title: string;
  category: string;
  categorySlug: string;
  priceLabel: string;
  compareLabel: string;
  off: number;
  image: string;
  storeName: string;
  storeHref: string;
  href: string;
};

export type MarketStore = {
  id: string;
  name: string;
  city: string;
  logo: string;
  href: string;
  count: number;
};

export type MarketCatalog = {
  products: MarketProduct[];
  stores: MarketStore[];
  categories: Array<{ name: string; slug: string; count: number }>;
};

type ShopRow = {
  id: string;
  name?: string | null;
  shop_domain?: string | null;
  primary_domain?: string | null;
  city?: string | null;
  logo_url?: string | null;
  currency?: string | null;
  password_enabled?: boolean | null;
};

type ProductRow = {
  id: string;
  shop_id: string;
  handle?: string | null;
  title?: string | null;
  product_type?: string | null;
  product_variants?: Array<{ price?: number | null; compare_at_price?: number | null; position?: number | null }> | null;
  product_media?: Array<{ src?: string | null; position?: number | null }> | null;
};

function categoryName(value: string | null | undefined) {
  const name = String(value || "").trim();
  return name || "More";
}

export async function loadMarket(host: string | null): Promise<MarketCatalog> {
  const db = supabaseAdmin();
  const { data: shopRows, error: shopError } = await db
    .from("shops")
    .select("id, name, shop_domain, primary_domain, city, logo_url, currency, password_enabled")
    .limit(200);
  if (shopError) throw new Error(shopError.message);

  const shops = ((shopRows ?? []) as ShopRow[]).filter((shop) => shop.id && !shop.password_enabled);
  const shopById = new Map(shops.map((shop) => [shop.id, shop]));
  if (!shopById.size) return { products: [], stores: [], categories: [] };

  const { data: productRows, error: productError } = await db
    .from("products")
    .select("id, shop_id, handle, title, product_type, product_variants(price, compare_at_price, position), product_media(src, position)")
    .eq("status", "active")
    .in("shop_id", [...shopById.keys()])
    .order("created_at", { ascending: false })
    .limit(480);
  if (productError) throw new Error(productError.message);

  const counts = new Map<string, number>();
  const products: MarketProduct[] = [];
  for (const raw of (productRows ?? []) as ProductRow[]) {
    const shop = shopById.get(raw.shop_id);
    const slug = shop ? shopSlug(shop) : "";
    if (!shop || !slug || !raw.handle) continue;
    const priced = customerProductPrices(raw);
    const variants = [...(priced.product_variants ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    const variant = variants.find((item) => typeof item.price === "number") ?? variants[0];
    const price = Number(variant?.price ?? 0);
    if (!price) continue;
    const media = [...(raw.product_media ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    const image = media.find((item) => item.src)?.src || "";
    if (!image) continue;
    const compare = Number(variant?.compare_at_price ?? 0);
    const showCompare = compare > price;
    const name = categoryName(raw.product_type);
    counts.set(shop.id, (counts.get(shop.id) || 0) + 1);
    products.push({
      id: raw.id,
      title: raw.title || "Product",
      category: name,
      categorySlug: handleize(name),
      priceLabel: formatMoney(price, shop.currency || "NGN"),
      compareLabel: showCompare ? formatMoney(compare, shop.currency || "NGN") : "",
      off: showCompare ? Math.round((1 - price / compare) * 100) : 0,
      image,
      storeName: shop.name || slug,
      storeHref: storefrontPath(shop, "/", host),
      href: storefrontPath(shop, `/products/${raw.handle}`, host),
    });
  }

  const stores: MarketStore[] = shops
    .map((shop) => ({
      id: shop.id,
      name: shop.name || shopSlug(shop),
      city: shop.city || "",
      logo: shop.logo_url || "",
      href: storefrontPath(shop, "/", host),
      count: counts.get(shop.id) || 0,
    }))
    .filter((shop) => shop.count > 0 && shop.href)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const categoryCounts = new Map<string, { name: string; slug: string; count: number }>();
  for (const product of products) {
    const current = categoryCounts.get(product.categorySlug);
    if (current) current.count += 1;
    else categoryCounts.set(product.categorySlug, { name: product.category, slug: product.categorySlug, count: 1 });
  }
  const categories = [...categoryCounts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return { products, stores, categories };
}
