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
