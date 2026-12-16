import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { cookies } from "next/headers";
import { getAccount } from "@/lib/auth/account";
import { SHOP_COOKIE } from "@/lib/auth/constants";
import { requireEmailVerifiedForSelling } from "@/lib/auth/email-verification";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import {
  attachProductImages,
  finishProductBootstrap,
  publishProduct,
} from "@/lib/shop/catalog";
import { handleize } from "@/lib/shop/handle";
import { isMissingRelation, getShop } from "@/lib/shop/shop";
import { nairaToKobo } from "@/lib/shop/money";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 60;

export async function GET(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const shop = await getShop();
    const q = new URL(request.url).searchParams.get("q")?.trim();
    const db = supabaseAdmin();
    let query = db
      .from("products")
      .select("id, title, handle, status, vendor, product_type, tags, updated_at, product_variants(id, price, sku), product_media(src, alt, position)")
      .eq("shop_id", shop.id)
      .order("updated_at", { ascending: false });
    if (q) query = query.or(`title.ilike.%${q}%,handle.ilike.%${q}%,vendor.ilike.%${q}%`);
    const { data, error } = await query.limit(200);
    if (error) {
      if (isMissingRelation(error)) return Response.json({ error: "Commerce tables are missing.", rows: [] }, { status: 503 });
      return shopError(error);
    }
    return Response.json({ rows: data ?? [] });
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

async function resolveShopId() {
  const selected = (await cookies()).get(SHOP_COOKIE)?.value;
  if (selected) {
    const account = await getAccount();
    const vendor = account?.first_name?.trim() || "Store";
    return { id: selected, name: vendor };
  }
  const shop = await getShop();
  return { id: shop.id, name: shop.name };
}

export async function POST(request: Request) {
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

    const price = nairaToKobo(Number(fields.price || 0));
    const compareAt = fields.compare_at_price ? nairaToKobo(Number(fields.compare_at_price)) : null;
    const inventory = isDigital ? 0 : Number(fields.inventory || 0);
    const sku = fields.sku ? String(fields.sku) : undefined;
    const title = String(fields.title || "").trim() || "Untitled product";
    const shouldPublish = wanted !== "draft" && wanted !== "archived";
    const mediaPending = files.length > 0 || Boolean(digitalFile);

    const shop = await resolveShopId();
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

    const insertPromise = supabaseAdmin().from("products").insert(row);

    const BUDGET_MS = Math.max(80, 900 - (Date.now() - started));
    const inserted = await Promise.race([
      insertPromise,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), BUDGET_MS)),
    ]);

    if (inserted?.error) {
      const message = String(inserted.error.message || "");
      if (/foreign key|shops_pkey|shop_id/i.test(message)) {
        return Response.json(
          { error: "Your shop is still finishing setup. Wait a second and try again." },
          { status: 409 },
        );
      }
      return shopError(inserted.error);
    }

    after(() => {
      void (async () => {
        try {
          if (!inserted) {
            const late = await insertPromise;
            if (late.error) throw new Error(late.error.message);
          }
          await finishProductBootstrap(
            { id: productId, shop_id: shop.id, title },
            { price, compare_at_price: compareAt, sku, inventory, vendor: String(row.vendor) },
          );
          if (isDigital || digitalFile) {
            const { setProductDigitalFlag, uploadDigitalFile } = await import("@/lib/shop/digital");
            await setProductDigitalFlag(shop.id, productId, true);
            if (digitalFile) await uploadDigitalFile(shop.id, productId, digitalFile);
          }
          if (files.length) await attachProductImages(productId, files, shop.id);
          if (shouldPublish) {
            await requireEmailVerifiedForSelling().catch(() => ({ ok: false }));
            try {
              await publishProduct(productId);
            } catch (error) {
              console.error("[products] deferred publish", error);
            }
          }
        } catch (error) {
          console.error("[products] deferred create", error);
        }
      })();
    });

    const ms = Date.now() - started;
    return Response.json(
      {
        product: {
          ...row,
          status: shouldPublish ? "active" : status,
        },
        media_pending: mediaPending,
        timing_ms: ms,
      },
      { status: 201, headers: { "Server-Timing": `product-create;dur=${ms}` } },
    );
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
