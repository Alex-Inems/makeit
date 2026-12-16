import { requireEmailVerifiedForSelling } from "@/lib/auth/email-verification";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { attachProductImages, createProduct, publishProduct } from "@/lib/shop/catalog";
import { getShop, isMissingRelation } from "@/lib/shop/shop";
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
    // Legacy single `file` field = cover image unless `digital` is present.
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
    const product = await createProduct({
      title: String(fields.title || "").trim() || "Untitled product",
      body_html: fields.body_html ? String(fields.body_html) : undefined,
      vendor: fields.vendor ? String(fields.vendor) : undefined,
      product_type: fields.product_type ? String(fields.product_type) : undefined,
      status: wanted === "archived" ? "archived" : "draft",
      tags,
      price: nairaToKobo(Number(fields.price || 0)),
      compare_at_price: fields.compare_at_price ? nairaToKobo(Number(fields.compare_at_price)) : null,
      sku: fields.sku ? String(fields.sku) : undefined,
      inventory: isDigital ? 0 : Number(fields.inventory || 0),
      seo_title: fields.seo_title ? String(fields.seo_title) : undefined,
      seo_description: fields.seo_description ? String(fields.seo_description) : undefined,
    });
    if (files.length) await attachProductImages(product.id, files);
    if (isDigital || digitalFile) {
      const shop = await getShop();
      const { setProductDigitalFlag, uploadDigitalFile } = await import("@/lib/shop/digital");
      if (digitalFile) {
        await uploadDigitalFile(shop.id, product.id, digitalFile);
      } else {
        await setProductDigitalFlag(shop.id, product.id, true);
      }
    }
    let status = product.status as string;
    if (wanted !== "draft" && wanted !== "archived") {
      // Soft email reminder only — never leave a photo-ready product stuck as draft.
      const gate = await requireEmailVerifiedForSelling();
      if (!gate.ok) {
        try {
          await publishProduct(product.id);
          status = "active";
          return Response.json(
            {
              product: { ...product, status },
              email_verification_required: true,
              warning: gate.error,
            },
            { status: 201 },
          );
        } catch (publishError) {
          return Response.json(
            { error: (publishError as Error).message || gate.error, email_verification_required: true, product: { ...product, status: "draft" } },
            { status: gate.status },
          );
        }
      }
      await publishProduct(product.id);
      status = "active";
    }
    return Response.json({ product: { ...product, status } }, { status: 201 });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
