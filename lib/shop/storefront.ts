import { supabaseAdmin } from "@/lib/supabase/admin";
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

export async function getPublishedProduct(handle: string) {
  const shop = await storefrontReady();
  if (!shop) return null;
  const { data } = await supabaseAdmin()
    .from("products")
    .select("*, product_variants(*), product_media(*)")
    .eq("shop_id", shop.id)
    .eq("handle", handle)
    .eq("status", "active")
    .maybeSingle();
  return data;
}

export async function getCollection(handle: string) {
  const shop = await storefrontReady();
  if (!shop) return null;
  if (handle === "all") {
    const { data: products } = await supabaseAdmin()
      .from("products")
      .select("*, product_variants(*), product_media(*)")
      .eq("shop_id", shop.id)
      .eq("status", "active")
      .order("title");
    return {
      title: "Products",
      handle: "all",
      collection_products: (products ?? []).map((product, position) => ({ position, products: product })),
    };
  }
  const { data } = await supabaseAdmin()
    .from("collections")
    .select("*, collection_products(position, products(*, product_variants(*), product_media(*)))")
    .eq("shop_id", shop.id)
    .eq("handle", handle)
    .maybeSingle();
  return data;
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
  const { data } = await supabaseAdmin().from("policies").select("*").eq("shop_id", shop.id).eq("handle", handle).maybeSingle();
  return data;
}

export async function getHomeCatalog(shopId: string) {
  const db = supabaseAdmin();
  const [{ data: products }, { data: collections }, { data: articles }] = await Promise.all([
    db
      .from("products")
      .select("handle, title, product_variants(price, compare_at_price), product_media(src, alt, position)")
      .eq("shop_id", shopId)
      .eq("status", "active")
      .order("title"),
    db.from("collections").select("handle, title, body_html, image_src").eq("shop_id", shopId).order("title"),
    db
      .from("articles")
      .select("handle, title, summary_html, published_at")
      .eq("shop_id", shopId)
      .order("published_at", { ascending: false })
      .limit(4),
  ]);
  return {
    products: products ?? [],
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
    .select("handle, title, product_variants(price, compare_at_price), product_media(src, alt)")
    .eq("shop_id", shopId)
    .eq("status", "active")
    .neq("handle", handle)
    .limit(4);
  return data ?? [];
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
