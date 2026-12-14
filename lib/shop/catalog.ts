import { supabaseAdmin } from "@/lib/supabase/admin";
import { handleize } from "./handle";
import { getShop } from "./shop";
import { uploadShopImage } from "./upload";

export async function nextOrderNumber(shopId: string) {
  const db = supabaseAdmin();
  const { data } = await db
    .from("orders")
    .select("order_number")
    .eq("shop_id", shopId)
    .order("order_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.order_number ?? 1000) + 1;
}

export async function defaultLocationId(shopId: string) {
  const db = supabaseAdmin();
  const { data } = await db.from("locations").select("id").eq("shop_id", shopId).eq("active", true).limit(1).maybeSingle();
  return data?.id as string | undefined;
}

export async function productImageCount(productId: string) {
  const { count } = await supabaseAdmin()
    .from("product_media")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId)
    .not("src", "is", null);
  return count ?? 0;
}

export async function assertProductCanGoLive(productId: string) {
  if (!(await productImageCount(productId))) {
    throw new Error("Add a photo before this product can go live.");
  }
  const { data, error } = await supabaseAdmin()
    .from("products")
    .select("is_digital, digital_storage_path")
    .eq("id", productId)
    .maybeSingle();
  // Migration 0013 not applied yet — skip digital-file gate.
  if (error) {
    const message = String(error.message || "").toLowerCase();
    if (message.includes("is_digital") || message.includes("digital_storage_path") || message.includes("schema cache")) {
      return;
    }
    throw new Error(error.message);
  }
  if (data?.is_digital && !data.digital_storage_path) {
    throw new Error("Upload the digital file (PDF, ZIP, etc.) before this product can go live.");
  }
}

export async function publishProduct(productId: string) {
  await assertProductCanGoLive(productId);
  const { error } = await supabaseAdmin()
    .from("products")
    .update({ status: "active", published_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", productId);
  if (error) throw new Error(error.message);
}

export async function attachProductImages(productId: string, files: File[]) {
  const shop = await getShop();
  const db = supabaseAdmin();
  const { data: last } = await db
    .from("product_media")
    .select("position")
    .eq("product_id", productId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  let position = (last?.position ?? 0) + 1;
  for (const file of files) {
    if (!(file instanceof File) || !file.size) continue;
    const src = await uploadShopImage(shop.id, file);
    const { error } = await db.from("product_media").insert({
      product_id: productId,
      src,
      alt: file.name || null,
      position,
      media_type: "image",
    });
    if (error) throw new Error(error.message);
    position += 1;
  }
}

export async function createProduct(input: {
  title: string;
  body_html?: string;
  vendor?: string;
  product_type?: string;
  status?: "active" | "draft" | "archived";
  tags?: string[];
  price?: number;
  compare_at_price?: number | null;
  sku?: string;
  inventory?: number;
  seo_title?: string;
  seo_description?: string;
}) {
  const shop = await getShop();
  const db = supabaseAdmin();
  const handle = handleize(input.title);
  const status = input.status === "archived" ? "archived" : "draft";
  const { data: product, error } = await db
    .from("products")
    .insert({
      shop_id: shop.id,
      title: input.title,
      handle,
      body_html: input.body_html ?? "",
      vendor: input.vendor ?? shop.name,
      product_type: input.product_type ?? "",
      status,
      tags: input.tags ?? [],
      published_at: null,
      seo_title: input.seo_title ?? null,
      seo_description: input.seo_description ?? null,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await db.from("product_options").insert({ product_id: product.id, name: "Title", position: 1 });
  const { data: variant, error: variantError } = await db
    .from("product_variants")
    .insert({
      product_id: product.id,
      shop_id: shop.id,
      title: "Default Title",
      sku: input.sku || handle.replace(/-/g, "").toUpperCase(),
      price: input.price ?? 0,
      compare_at_price: input.compare_at_price ?? null,
    })
    .select("*")
    .single();
  if (variantError) throw new Error(variantError.message);

  const { data: item, error: itemError } = await db
    .from("inventory_items")
    .insert({
      shop_id: shop.id,
      variant_id: variant.id,
      sku: variant.sku,
      tracked: true,
      cost: Math.round((input.price ?? 0) * 0.45),
    })
    .select("*")
    .single();
  if (itemError) throw new Error(itemError.message);

  const locationId = await defaultLocationId(shop.id);
  if (locationId) {
    await db.from("inventory_levels").insert({
      inventory_item_id: item.id,
      location_id: locationId,
      available: input.inventory ?? 0,
    });
  }

  const { data: all } = await db.from("collections").select("id").eq("shop_id", shop.id).eq("handle", "all").maybeSingle();
  if (all?.id) {
    await db.from("collection_products").insert({ collection_id: all.id, product_id: product.id, position: 1 });
  }

  return product;
}

export async function productWithVariants(idOrHandle: { id?: string; handle?: string }) {
  const shop = await getShop();
  const db = supabaseAdmin();
  let query = db
    .from("products")
    .select(
      "*, product_variants(*, inventory_items(inventory_levels(available))), product_options(*, product_option_values(*)), product_media(*), collection_products(collection_id, collections(id, title, handle))",
    )
    .eq("shop_id", shop.id);
  if (idOrHandle.id) query = query.eq("id", idOrHandle.id);
  if (idOrHandle.handle) query = query.eq("handle", idOrHandle.handle);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
