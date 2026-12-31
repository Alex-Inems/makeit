import { supabaseAdmin } from "@/lib/supabase/admin";
import { listableProducts, productHasImage, PRODUCT_SELECT } from "@/lib/storefront/model";
import { customerProductPrices } from "@/lib/shop/price-fees";
import { listStoreProducts } from "./catalog-grid";
import type { GridSort } from "./catalog-page";
import { ensureStorePolicies, policyByHandle, policyShopFrom } from "./policies";
import { getStorefrontShop, isMissingRelation } from "./shop";

export async function storefrontReady() {
  try {
    return await getStorefrontShop();
  } catch (error) {
    const err = error as { message?: string };
    if (
      isMissingRelation(err) ||
      err.message?.includes("schema cache") ||
      err.message?.includes("No shop") ||
      err.message?.includes("Store not found")
    ) {
      return null;
    }
    throw error;
  }
}

function unwrapProduct(value: unknown) {
  if (!value) return null;
  return (Array.isArray(value) ? value[0] : value) as { product_media?: Array<{ src?: string | null }> } | null;
}

export async function getPublishedProduct(handle: string) {
  const shop = await storefrontReady();
  if (!shop) return null;
  const { data } = await supabaseAdmin()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("shop_id", shop.id)
    .eq("handle", handle)
    .eq("status", "active")
    .maybeSingle();
  if (!data || !productHasImage(data)) return null;
  const priced = customerProductPrices(data);
  // Optional digital meta (migration 0013). Ignore if columns are missing.
  const { data: digital } = await supabaseAdmin()
    .from("products")
    .select("is_digital, digital_filename, digital_content_type, digital_size_bytes")
    .eq("id", data.id)
    .maybeSingle();
  return digital ? { ...priced, ...digital } : priced;
}

export async function getCollection(handle: string) {
  const shop = await storefrontReady();
  if (!shop) return null;
  if (handle === "all") {
    const { data: products } = await supabaseAdmin()
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("shop_id", shop.id)
      .eq("status", "active")
      .order("title");
    const visible = listableProducts(products).map((product) => customerProductPrices(product));
    return {
      title: "Products",
      handle: "all",
      collection_products: visible.map((product, position) => ({ position, products: product })),
    };
  }
  const { data } = await supabaseAdmin()
    .from("collections")
    .select(`*, collection_products(position, products(${PRODUCT_SELECT}))`)
    .eq("shop_id", shop.id)
    .eq("handle", handle)
    .maybeSingle();
  if (!data) return data;
  const rows = (data.collection_products ?? [])
    .filter((row: { products?: unknown }) => productHasImage(unwrapProduct(row.products)))
    .map((row: { products?: unknown }) => {
      const product = unwrapProduct(row.products);
      return product ? { ...row, products: customerProductPrices(product) } : row;
    });
  return { ...data, collection_products: rows };
}

export async function getPage(handle: string) {
  const shop = await storefrontReady();
  if (!shop) return null;
  const { data } = await supabaseAdmin().from("pages").select("*").eq("shop_id", shop.id).eq("handle", handle).maybeSingle();
  return data;
}

export async function getPolicy(handle: string) {
  const shop = await storefrontReady();
  if (!shop) return null;
  await ensureStorePolicies(shop);
  const { data } = await supabaseAdmin().from("policies").select("*").eq("shop_id", shop.id).eq("handle", handle).maybeSingle();
  if (data?.body && data.body.length >= 800) return data;
  return policyByHandle(handle, policyShopFrom(shop));
}

export async function getHomeCatalog(
  shopId: string,
  options: { q?: string; collection?: string | null; sort?: GridSort } = {},
) {
  const db = supabaseAdmin();
  const [{ products, hasMore }, { data: collections }, { data: articles }] = await Promise.all([
    listStoreProducts(db, shopId, options),
    db.from("collections").select("handle, title, image_src").eq("shop_id", shopId).order("title"),
    db
      .from("articles")
      .select("handle, title, summary_html, body_html, published_at, image_src")
      .eq("shop_id", shopId)
      .order("published_at", { ascending: false })
      .limit(12),
  ]);
  return {
    products,
    hasMore,
    collections: collections ?? [],
    articles: articles ?? [],
  };
}

export async function getArticles(shopId: string) {
  const { data } = await supabaseAdmin()
    .from("articles")
    .select("handle, title, summary_html, author, published_at")
    .eq("shop_id", shopId)
    .order("published_at", { ascending: false });
  return data ?? [];
}

export async function getRelatedProducts(shopId: string, handle: string) {
  const { data } = await supabaseAdmin()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("shop_id", shopId)
    .eq("status", "active")
    .neq("handle", handle)
    .limit(8);
  return listableProducts(data).slice(0, 4).map((product) => customerProductPrices(product));
}

export async function getArticle(blog: string, article: string) {
  const shop = await storefrontReady();
  if (!shop) return null;
  const { data } = await supabaseAdmin()
    .from("articles")
    .select("*")
    .eq("shop_id", shop.id)
    .eq("handle", article)
    .maybeSingle();
  return data;
}
