import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { isMissingRelation } from "@/lib/shop/shop";

import { digitalExt, hasDigitalFile, isDigitalProductRow, publicDigitalMeta } from "@/lib/shop/digital-meta";

export { digitalExt, hasDigitalFile, isDigitalProductRow, publicDigitalMeta };

export const DIGITAL_BUCKET = "digital-goods";
export const MAX_DIGITAL_BYTES = 40 * 1024 * 1024;

async function ensureDigitalBucket() {
  const db = supabaseAdmin();
  try {
    await db.storage.createBucket(DIGITAL_BUCKET, { public: false, fileSizeLimit: MAX_DIGITAL_BYTES });
  } catch {
    /* bucket may already exist */
  }
}

export async function uploadDigitalFile(shopId: string, productId: string, file: File) {
  if (!file.size) throw new Error("Choose a file to sell.");
  if (file.size > MAX_DIGITAL_BYTES) throw new Error("Digital files must be 40MB or smaller.");
  const type = file.type || "application/octet-stream";
  const ext = digitalExt(type, file.name);
  if (!ext) throw new Error("Use PDF, ZIP, Word, Excel, text, MP3, or MP4.");
  await ensureDigitalBucket();
  const db = supabaseAdmin();
  const path = `${shopId}/${productId}/${crypto.randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error } = await db.storage.from(DIGITAL_BUCKET).upload(path, bytes, {
    contentType: type,
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data: existing } = await db
    .from("products")
    .select("digital_storage_path")
    .eq("id", productId)
    .eq("shop_id", shopId)
    .maybeSingle();
  if (existing?.digital_storage_path) {
    try {
      await db.storage.from(DIGITAL_BUCKET).remove([existing.digital_storage_path]);
    } catch {
      /* ignore stale object */
    }
  }

  const { error: updateError } = await db
    .from("products")
    .update({
      is_digital: true,
      digital_storage_path: path,
      digital_filename: file.name.slice(0, 180) || `download.${ext}`,
      digital_content_type: type,
      digital_size_bytes: file.size,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId)
    .eq("shop_id", shopId);
  if (updateError) {
    if (isMissingRelation(updateError)) {
      throw new Error("Digital products need migration 0013_digital_products.sql applied.");
    }
    throw new Error(updateError.message);
  }

  await db
    .from("product_variants")
    .update({
      requires_shipping: false,
      inventory_management: "not_tracked",
      updated_at: new Date().toISOString(),
    })
    .eq("product_id", productId);

  return {
    filename: file.name.slice(0, 180) || `download.${ext}`,
    content_type: type,
    size_bytes: file.size,
  };
}

export async function clearDigitalFile(shopId: string, productId: string) {
  const db = supabaseAdmin();
  const { data } = await db
    .from("products")
    .select("digital_storage_path")
    .eq("id", productId)
    .eq("shop_id", shopId)
    .maybeSingle();
  if (data?.digital_storage_path) {
    try {
      await db.storage.from(DIGITAL_BUCKET).remove([data.digital_storage_path]);
    } catch {
      /* ignore */
    }
  }
  const { error } = await db
    .from("products")
    .update({
      digital_storage_path: null,
      digital_filename: null,
      digital_content_type: null,
      digital_size_bytes: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId)
    .eq("shop_id", shopId);
  if (error) throw new Error(error.message);
}

export async function setProductDigitalFlag(shopId: string, productId: string, isDigital: boolean) {
  const db = supabaseAdmin();
  const { error } = await db
    .from("products")
    .update({ is_digital: isDigital, updated_at: new Date().toISOString() })
    .eq("id", productId)
    .eq("shop_id", shopId);
  if (error) {
    if (isMissingRelation(error)) throw new Error("Digital products need migration 0013_digital_products.sql applied.");
    throw new Error(error.message);
  }
  await db
    .from("product_variants")
    .update({
      requires_shipping: !isDigital,
      inventory_management: isDigital ? "not_tracked" : "tracked",
      updated_at: new Date().toISOString(),
    })
    .eq("product_id", productId);
}

export async function cartHasOnlyDigital(variantIds: string[]) {
  if (!variantIds.length) return false;
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("product_variants")
    .select("id, products(is_digital)")
    .in("id", variantIds);
  if (error) {
    if (isMissingRelation(error)) return false;
    throw new Error(error.message);
  }
  if (!data?.length) return false;
  return data.every((row) => {
    const product = Array.isArray(row.products) ? row.products[0] : row.products;
    return Boolean((product as { is_digital?: boolean } | null)?.is_digital);
  });
}

export async function listPaidDigitalDownloads(orderId: string, shopId: string, email: string) {
  const db = supabaseAdmin();
  const { data: order, error } = await db
    .from("orders")
    .select("id, email, financial_status, order_line_items(product_id, title, quantity)")
    .eq("id", orderId)
    .eq("shop_id", shopId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!order) return { paid: false, items: [] as Array<Record<string, unknown>> };
  if (String(order.email || "").toLowerCase() !== email.trim().toLowerCase()) {
    return { paid: false, items: [] as Array<Record<string, unknown>> };
  }
  const paid = String(order.financial_status || "").toLowerCase() === "paid";
  const productIds = [...new Set((order.order_line_items ?? []).map((line) => line.product_id).filter(Boolean))] as string[];
  if (!productIds.length) return { paid, items: [] as Array<Record<string, unknown>> };

  const { data: products, error: productError } = await db
    .from("products")
    .select("id, title, is_digital, digital_filename, digital_content_type, digital_size_bytes, digital_storage_path")
    .eq("shop_id", shopId)
    .in("id", productIds);
  if (productError) {
    if (isMissingRelation(productError)) return { paid, items: [] as Array<Record<string, unknown>> };
    throw new Error(productError.message);
  }

  const items = (products ?? [])
    .filter((product) => product.is_digital && product.digital_storage_path)
    .map((product) => ({
      product_id: product.id,
      title: product.title,
      filename: product.digital_filename,
      content_type: product.digital_content_type,
      size_bytes: product.digital_size_bytes,
      ready: paid,
      download_path: paid ? `/api/shop/orders/${orderId}/digital/${product.id}` : null,
    }));

  return { paid, items };
}

export async function signedDigitalDownload(input: {
  orderId: string;
  productId: string;
  shopId: string;
  email: string;
}) {
  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("id, email, financial_status, order_line_items(product_id)")
    .eq("id", input.orderId)
    .eq("shop_id", input.shopId)
    .maybeSingle();
  if (!order) throw new Error("Order not found");
  if (String(order.email || "").toLowerCase() !== input.email.trim().toLowerCase()) {
    throw new Error("Order not found");
  }
  if (String(order.financial_status || "").toLowerCase() !== "paid") {
    throw new Error("Pay for this order to unlock your download.");
  }
  const onOrder = (order.order_line_items ?? []).some((line) => line.product_id === input.productId);
  if (!onOrder) throw new Error("This file is not part of your order.");

  const { data: product, error } = await db
    .from("products")
    .select("id, is_digital, digital_storage_path, digital_filename, digital_content_type")
    .eq("id", input.productId)
    .eq("shop_id", input.shopId)
    .maybeSingle();
  if (error) {
    if (isMissingRelation(error)) throw new Error("Digital products need migration 0013_digital_products.sql applied.");
    throw new Error(error.message);
  }
  if (!product?.is_digital || !product.digital_storage_path) throw new Error("Download not available.");

  await ensureDigitalBucket();
  const { data: signed, error: signError } = await db.storage
    .from(DIGITAL_BUCKET)
    .createSignedUrl(product.digital_storage_path, 60, {
      download: product.digital_filename || "download",
    });
  if (signError || !signed?.signedUrl) throw new Error(signError?.message || "Could not prepare download.");
  return {
    url: signed.signedUrl,
    filename: product.digital_filename || "download",
    content_type: product.digital_content_type || "application/octet-stream",
  };
}

export async function markOrderPaid(shopId: string, orderId: string, note?: string) {
  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("id, name, email, note, financial_status, order_line_items(product_id)")
    .eq("id", orderId)
    .eq("shop_id", shopId)
    .maybeSingle();
  if (!order) throw new Error("Order not found");

  const alreadyPaid = String(order.financial_status || "").toLowerCase() === "paid";

  await db
    .from("orders")
    .update({
      financial_status: "paid",
      total_outstanding: 0,
      note: note || order.note,
    })
    .eq("id", orderId)
    .eq("shop_id", shopId);
  await db.from("transactions").update({ status: "success" }).eq("order_id", orderId);

  const productIds = [...new Set((order.order_line_items ?? []).map((line) => line.product_id).filter(Boolean))] as string[];
  if (!productIds.length) return;
  const { data: products } = await db.from("products").select("id, is_digital").in("id", productIds);
  const digitalIds = (products ?? []).filter((row) => row.is_digital).map((row) => row.id);
  const allDigital = (products ?? []).length > 0 && digitalIds.length === (products ?? []).length;
  if (allDigital) {
    await db.from("orders").update({ fulfillment_status: "fulfilled" }).eq("id", orderId);
  }

  if (!alreadyPaid && digitalIds.length && order.email) {
    try {
      const { preferredStorefrontUrl } = await import("@/lib/shop/domains");
      const { notifyDigitalReady } = await import("@/lib/shop/notify");
      const { normalizeShopRow } = await import("@/lib/shop/domain-column");
      const { data: shopRow } = await db.from("shops").select("*").eq("id", shopId).maybeSingle();
      if (shopRow) {
        const shop = normalizeShopRow(shopRow) as import("@/lib/shop/shop").Shop;
        const base = preferredStorefrontUrl(shop).replace(/\/$/, "");
        const downloadUrl = `${base}/account/downloads?order=${orderId}`;
        await notifyDigitalReady(shop, { id: orderId, name: order.name || "Your order", email: order.email }, downloadUrl);
      }
    } catch (error) {
      console.error("[notify] digital ready", error);
    }
  }
}
