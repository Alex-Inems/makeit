import { supabaseAdmin } from "@/lib/supabase/admin";
import { listBrandAds } from "@/lib/shop/brand-ads";
import { shopDomainColumn, normalizeShopRows } from "@/lib/shop/domain-column";
import { incomingHost, shopSlug, storefrontPath } from "@/lib/shop/url";

export type StoreAd = {
  id: string;
  name: string;
  slug: string;
  href: string;
  image: string;
  tagline: string;
  city: string | null;
  kind: "store" | "brand";
  cta: string;
};

const AD_LIMIT = 10;
const SHOP_SCAN_LIMIT = 250;

type BrandBits = { banner_url?: string; tagline?: string; slogan?: string };
type MediaRow = { src?: string | null; position?: number | null };
type ProductRow = { shop_id?: string | null; product_media?: MediaRow[] | MediaRow | null };

function firstProductImage(rows: ProductRow[], shopId: string) {
  for (const row of rows) {
    if (String(row.shop_id) !== shopId) continue;
    const media = (Array.isArray(row.product_media) ? row.product_media : row.product_media ? [row.product_media] : [])
      .filter((item) => item.src)
      .slice()
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    const src = String(media[0]?.src || "").trim();
    if (src) return src;
  }
  return "";
}

function cleanTagline(name: string, brand: BrandBits, city: string | null) {
  const raw = String(brand.tagline || brand.slogan || "").trim();
  const generic = !raw || /^shop\s+/i.test(raw) || /^fast$/i.test(raw) || raw.toLowerCase() === name.toLowerCase();
  if (!generic) return city ? `${raw} · ${city}` : raw;
  if (city) return `The ${city} edit`;
  return "Shop the new collection";
}

function brandScore(input: { name: string; banner: string; productImage: string; tagline: string; city: string | null }) {
  let score = 0;
  if (input.banner) score += 8;
  if (input.productImage) score += 5;
  if (input.tagline) score += 3;
  if (input.city) score += 1;
  if (!/^bench shop\b/i.test(input.name) && !/^f\d+$/i.test(input.name)) score += 4;
  return score;
}

function mixAds(brands: StoreAd[], stores: StoreAd[], limit: number) {
  const mixed: StoreAd[] = [];
  let brandIndex = 0;
  let storeIndex = 0;
  while (mixed.length < limit && (brandIndex < brands.length || storeIndex < stores.length)) {
    if (brandIndex < brands.length) mixed.push(brands[brandIndex++]);
    if (mixed.length >= limit) break;
    if (storeIndex < stores.length) mixed.push(stores[storeIndex++]);
  }
  return mixed;
}

async function listOtherStoreAds(currentShopId: string, request: Request): Promise<StoreAd[]> {
  const db = supabaseAdmin();
  const domainCol = await shopDomainColumn();
  const select =
    domainCol === "myshopify_domain"
      ? "id, name, myshopify_domain, primary_domain, logo_url, city"
      : "id, name, shop_domain, primary_domain, logo_url, city";
  const { data, error } = await db.from("shops").select(select).neq("id", currentShopId).limit(SHOP_SCAN_LIMIT);
  if (error || !data?.length) return [];

  const shops = normalizeShopRows(data as Array<Record<string, unknown>>).filter((shop) =>
    Boolean(shopSlug(shop as { shop_domain?: string | null; primary_domain?: string | null })),
  );
  if (!shops.length) return [];

  const ids = shops.map((shop) => String(shop.id));
  const [{ data: settings }, { data: products }] = await Promise.all([
    db.from("shop_settings").select("shop_id, brand").in("shop_id", ids),
    db.from("products").select("shop_id, product_media(src, position)").in("shop_id", ids).eq("status", "active"),
  ]);
  const brandByShop = new Map((settings ?? []).map((row) => [String(row.shop_id), (row.brand || {}) as BrandBits]));
  const productRows = (products ?? []) as ProductRow[];
  const host = incomingHost(request.headers);

  return shops
    .map((shop) => {
      const id = String(shop.id);
      const brand = brandByShop.get(id) || {};
      const name = String(shop.name || "Store");
      const city = shop.city ? String(shop.city) : null;
      const banner = String(brand.banner_url || "").trim();
      const productImage = firstProductImage(productRows, id);
      const rawTagline = String(brand.tagline || brand.slogan || "").trim();
      const slug = shopSlug(shop as { shop_domain?: string | null; primary_domain?: string | null });
      return {
        score: brandScore({ name, banner, productImage, tagline: rawTagline, city }),
        ad: {
          id,
          name,
          slug,
          href: storefrontPath(shop as { shop_domain?: string | null; primary_domain?: string | null }, "", host),
          image: banner || productImage,
          tagline: cleanTagline(name, brand, city),
          city,
          kind: "store" as const,
          cta: "Shop now",
        } satisfies StoreAd,
      };
    })
    .sort((a, b) => b.score - a.score || a.ad.name.localeCompare(b.ad.name))
    .slice(0, AD_LIMIT)
    .map((item) => item.ad);
}

export async function listStoreAds(currentShopId: string, request: Request): Promise<StoreAd[]> {
  const brands = listBrandAds();
  const stores = await listOtherStoreAds(currentShopId, request).catch(() => [] as StoreAd[]);
  const brandSlots = Math.min(brands.length, AD_LIMIT);
  const storeSlots = Math.min(stores.length, AD_LIMIT - brandSlots);
  return mixAds(brands.slice(0, brandSlots), stores.slice(0, storeSlots), AD_LIMIT);
}
