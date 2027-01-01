import { randomUUID } from "node:crypto";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import {
  attachProductImages,
  finishProductBootstrap,
  publishProduct,
} from "@/lib/shop/catalog";
import { handleize } from "@/lib/shop/handle";
import { isMissingRelation, getShop } from "@/lib/shop/shop";
import { nairaToKobo, parseNaira } from "@/lib/shop/money";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 60;

const productListCache = new Map<string, { at: number; body: { rows: unknown[] } }>();
const PRODUCT_LIST_MS = 45_000;

export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const q = new URL(request.url).searchParams.get("q")?.trim();
    const cacheKey = `${shop.id}:${q || ""}`;
    const cached = productListCache.get(cacheKey);
    if (cached && Date.now() - cached.at < PRODUCT_LIST_MS) return Response.json(cached.body);
    const db = supabaseAdmin();
    let query = db
      .from("products")
      .select("id, title, handle, status, vendor, product_type, tags, updated_at, product_variants(id, price, cost, sku), product_media(src, alt, position)")
      .eq("shop_id", shop.id)
      .order("updated_at", { ascending: false });
    if (q) query = query.or(`title.ilike.%${q}%,handle.ilike.%${q}%,vendor.ilike.%${q}%`);
    const { data, error } = await query.limit(200);
    if (error) {
      if (isMissingRelation(error)) return Response.json({ error: "Commerce tables are missing.", rows: [] }, { status: 503 });
      return shopError(error);
    }
    const body = { rows: data ?? [] };
    if (!q) productListCache.set(cacheKey, { at: Date.now(), body });
    return Response.json(body);
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

async function readCreateInput(
  request: Request,
): Promise<{ fields: Record<string, unknown>; files: File[]; digitalFile: File | null }> {
  const type = request.headers.get("content-type") || "";
  if (type.includes("multipart/form-data")) {
    const form = await request.formData();
    const digitalRaw = form.get("digital");
    const digitalFile = digitalRaw instanceof File && digitalRaw.size > 0 ? digitalRaw : null;
    const files = [...form.getAll("images")].filter((item): item is File => item instanceof File && item.size > 0);
    if (!files.length && !digitalFile) {
      const legacy = form.get("file");
      if (legacy instanceof File && legacy.size > 0) files.push(legacy);
    } else {
      for (const item of form.getAll("file")) {
        if (item instanceof File && item.size > 0 && item !== digitalFile) files.push(item);
      }
    }
    const fields: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") fields[key] = value;
    }
    return { fields, files, digitalFile };
  }
  return { fields: (await request.json()) as Record<string, unknown>, files: [], digitalFile: null };
}

export async function POST(request: Request) {
  productListCache.clear();
  const started = Date.now();
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const { fields, files, digitalFile } = await readCreateInput(request);
    const wanted = String(fields.status || "active");
    const isDigital = String(fields.is_digital || "") === "1" || String(fields.is_digital || "").toLowerCase() === "true";
    const tags = Array.isArray(fields.tags)
      ? fields.tags.map(String)
      : String(fields.tags || "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean);

    const priceNaira = parseNaira(fields.price);
    if (!Number.isFinite(priceNaira) || priceNaira < 0) {
      return Response.json({ error: "Enter a price like 30,000" }, { status: 400 });
    }
    const price = nairaToKobo(priceNaira);
    const compareNaira = fields.compare_at_price ? parseNaira(fields.compare_at_price) : null;
    const compareAt = compareNaira && Number.isFinite(compareNaira) ? nairaToKobo(compareNaira) : null;
    const physical = String(fields.product_type || "") === "Physical Product";
    const supplierNaira =
      fields.supplier_price !== undefined && fields.supplier_price !== "" ? parseNaira(fields.supplier_price) : physical ? 0 : null;
    if (physical && (supplierNaira === null || !Number.isFinite(supplierNaira) || supplierNaira < 0)) {
      return Response.json({ error: "Enter a supplier price like 18,000" }, { status: 400 });
    }
    if (supplierNaira !== null && (!Number.isFinite(supplierNaira) || supplierNaira < 0)) {
      return Response.json({ error: "Enter a supplier price like 18,000" }, { status: 400 });
    }
    const cost = supplierNaira !== null ? nairaToKobo(supplierNaira) : null;
    const inventory = isDigital ? 0 : Number(fields.inventory || 0);
    const sku = fields.sku ? String(fields.sku) : undefined;
    const title = String(fields.title || "").trim() || "Untitled product";
    const shouldPublish = wanted !== "draft" && wanted !== "archived";
    const mediaPending = files.length > 0 || Boolean(digitalFile);

    const shop = await getShop();
    const productId = randomUUID();
    const handle = handleize(title);
    const status = wanted === "archived" ? "archived" : "draft";
    const row = {
      id: productId,
      shop_id: shop.id,
      title,
      handle,
      body_html: fields.body_html ? String(fields.body_html) : "",
      vendor: fields.vendor ? String(fields.vendor) : shop.name,
      product_type: fields.product_type ? String(fields.product_type) : "",
      status,
      tags,
      published_at: null as string | null,
      seo_title: fields.seo_title ? String(fields.seo_title) : null,
      seo_description: fields.seo_description ? String(fields.seo_description) : null,
    };

    const inserted = await supabaseAdmin().from("products").insert(row);
    if (inserted.error) {
      const message = String(inserted.error.message || "");
      if (/foreign key|shops_pkey|shop_id/i.test(message)) {
        return Response.json(
          { error: "Your shop is still finishing setup. Wait a second and try again." },
          { status: 409 },
        );
      }
      return shopError(inserted.error);
    }

    let rawVariants: unknown = fields.variants;
    if (typeof rawVariants === "string" && rawVariants.trim()) {
      try {
        rawVariants = JSON.parse(rawVariants);
      } catch {
        rawVariants = [];
      }
    }
    const variants = Array.isArray(rawVariants)
      ? rawVariants
          .map((item) => {
            const variant = item as { title?: string; price?: number; inventory?: number };
            return {
              title: String(variant.title || "").trim(),
              price: nairaToKobo(parseNaira(variant.price) || 0),
              inventory: Number(variant.inventory || 0),
              cost,
            };
          })
          .filter((item) => item.title)
      : [];
    let collectionId = fields.collection_id ? String(fields.collection_id) : "";
    if (!collectionId) {
      const { data: general } = await supabaseAdmin()
        .from("collections")
        .select("id")
        .eq("shop_id", shop.id)
        .eq("handle", "general")
        .maybeSingle();
      collectionId = general?.id || "";
    }
    await finishProductBootstrap(
      { id: productId, shop_id: shop.id, title },
      {
        price,
        compare_at_price: compareAt,
        cost,
        sku,
        inventory,
        vendor: String(row.vendor),
        collection_id: collectionId || undefined,
        variants,
      },
    );
    if (isDigital || digitalFile) {
      const { setProductDigitalFlag, uploadDigitalFile } = await import("@/lib/shop/digital");
      await setProductDigitalFlag(shop.id, productId, true);
      if (digitalFile) await uploadDigitalFile(shop.id, productId, digitalFile);
    }
    if (files.length) await attachProductImages(productId, files, shop.id);
    if (shouldPublish && (files.length || !mediaPending)) {
      try {
        await publishProduct(productId);
        row.status = "active";
        row.published_at = new Date().toISOString();
      } catch (error) {
        console.error("[products] publish", error);
      }
    }

    const ms = Date.now() - started;
    return Response.json(
      {
        product: {
          ...row,
          status: row.status,
        },
        media_pending: mediaPending && !files.length,
        timing_ms: ms,
      },
      { status: 201, headers: { "Server-Timing": `product-create;dur=${ms}` } },
    );
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
