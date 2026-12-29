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

export async function attachProductImages(productId: string, files: File[], shopId?: string) {
  const shop = shopId ? { id: shopId } : await getShop();
  const db = supabaseAdmin();
  const { data: last } = await db
    .from("product_media")
    .select("position")
    .eq("product_id", productId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const position = (last?.position ?? 0) + 1;
  const usable = files.filter((file) => file instanceof File && file.size > 0);
  const uploaded = await Promise.all(
    usable.map(async (file, index) => {
      const src = await uploadShopImage(shop.id, file);
      return { src, alt: file.name || null, position: position + index };
    }),
  );
  if (!uploaded.length) return;
  const { error } = await db.from("product_media").insert(
    uploaded.map((row) => ({
      product_id: productId,
      src: row.src,
      alt: row.alt,
      position: row.position,
      media_type: "image",
    })),
  );
  if (error) throw new Error(error.message);
}

/** Variant / inventory / collection rows — safe to finish after the create response. */
export async function finishProductBootstrap(
  product: { id: string; shop_id: string; title?: string },
  input: {
    price?: number;
    compare_at_price?: number | null;
    cost?: number | null;
    sku?: string;
    inventory?: number;
    vendor?: string;
    collection_id?: string;
    variants?: Array<{ title: string; price: number; inventory?: number; cost?: number | null }>;
  },
) {
  const db = supabaseAdmin();
  const handle = handleize(input.sku || product.title || product.id);
  const extraVariants = (input.variants || []).filter((item) => item.title.trim());
  const optionName = extraVariants.length ? "Variant" : "Title";
  const variantRows = extraVariants.length
    ? extraVariants.map((item, index) => ({
        product_id: product.id,
        shop_id: product.shop_id,
        title: item.title.trim(),
        option1: item.title.trim(),
        sku: `${handle.replace(/-/g, "").toUpperCase().slice(0, 24)}${index + 1}`,
        price: item.price,
        compare_at_price: input.compare_at_price ?? null,
        cost: item.cost ?? input.cost ?? null,
        position: index + 1,
      }))
    : [
        {
          product_id: product.id,
          shop_id: product.shop_id,
          title: "Default Title",
          sku: input.sku || handle.replace(/-/g, "").toUpperCase().slice(0, 32),
          price: input.price ?? 0,
          compare_at_price: input.compare_at_price ?? null,
          cost: input.cost ?? null,
        },
      ];
  const [, variantResult] = await Promise.all([
    db.from("product_options").insert({ product_id: product.id, name: optionName, position: 1 }),
    db.from("product_variants").insert(variantRows).select("*"),
  ]);
  const createdVariants = variantResult.data ?? [];
  if (variantResult.error || !createdVariants.length) throw new Error(variantResult.error?.message || "Could not create variant");
  const variant = createdVariants[0];

  const [{ data: item, error: itemError }, locationId, allCollection] = await Promise.all([
    db
      .from("inventory_items")
      .insert({
        shop_id: product.shop_id,
        variant_id: variant.id,
        sku: variant.sku,
        tracked: true,
        cost: input.cost ?? null,
      })
      .select("*")
      .single(),
    defaultLocationId(product.shop_id),
    db.from("collections").select("id").eq("shop_id", product.shop_id).eq("handle", "all").maybeSingle(),
  ]);
  if (itemError || !item) throw new Error(itemError?.message || "Could not create inventory");

  await Promise.all([
    locationId
      ? db.from("inventory_levels").insert({
          inventory_item_id: item.id,
          location_id: locationId,
          available: extraVariants[0]?.inventory ?? input.inventory ?? 0,
        })
      : Promise.resolve(),
    allCollection.data?.id
      ? db.from("collection_products").insert({
          collection_id: allCollection.data.id,
          product_id: product.id,
          position: 1,
        })
      : Promise.resolve(),
    input.collection_id && input.collection_id !== allCollection.data?.id
      ? db.from("collection_products").insert({
          collection_id: input.collection_id,
          product_id: product.id,
          position: 1,
        })
      : Promise.resolve(),
  ]);

  if (createdVariants.length > 1) {
    await Promise.all(
      createdVariants.slice(1).map(async (extra, index) => {
        const { data: extraItem } = await db
          .from("inventory_items")
          .insert({
            shop_id: product.shop_id,
            variant_id: extra.id,
            sku: extra.sku,
            tracked: true,
            cost: extra.cost ?? input.cost ?? null,
          })
          .select("id")
          .single();
        if (extraItem && locationId) {
          await db.from("inventory_levels").insert({
            inventory_item_id: extraItem.id,
            location_id: locationId,
            available: extraVariants[index + 1]?.inventory ?? input.inventory ?? 0,
          });
        }
      }),
    );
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
  /** When true, only insert the products row — caller schedules finishProductBootstrap. */
  deferBootstrap?: boolean;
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

  if (input.deferBootstrap) {
    return Object.assign(product, {
      _bootstrap: {
        price: input.price,
        compare_at_price: input.compare_at_price,
        sku: input.sku,
        inventory: input.inventory,
        vendor: input.vendor ?? shop.name,
      },
      _shopId: shop.id,
    });
  }

  await finishProductBootstrap(product, input);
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
