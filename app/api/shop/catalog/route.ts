import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError } from "@/lib/shop/guard";
import { peekStorefrontShop, publicShop, isMissingRelation } from "@/lib/shop/shop";
import { storeBrandFrom } from "@/lib/storefront/brand";
import { applyPreviewLook } from "@/lib/storefront/templates";
import { listableProducts, productHasImage, PRODUCT_SELECT } from "@/lib/storefront/model";
import { customerProductPrices } from "@/lib/shop/price-fees";
import { listStoreProducts } from "@/lib/shop/catalog-grid";
import { gridSort } from "@/lib/shop/catalog-page";

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const { searchParams } = new URL(request.url);
    const handle = searchParams.get("handle");
    const collection = searchParams.get("collection");
    const q = searchParams.get("q");
    const offset = Number(searchParams.get("offset") || "0");
    const sort = gridSort(searchParams.get("sort"));
    const group = searchParams.get("group");
    const db = supabaseAdmin();
    const { data: settings } = await db.from("shop_settings").select("brand, payments").eq("shop_id", shop.id).maybeSingle();
    const previewLook = searchParams.get("preview_template") || request.headers.get("x-makeit-preview-template");
    const brand = applyPreviewLook(storeBrandFrom(shop, settings), previewLook);
    const shopPayload = { ...publicShop(shop), ...brand };

    if (handle) {
      const { data, error } = await db
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("shop_id", shop.id)
        .eq("handle", handle)
        .eq("status", "active")
        .maybeSingle();
      if (error) return shopError(error);
      let product = data && productHasImage(data) ? customerProductPrices(data) : null;
      if (product?.id) {
        const { data: digital } = await db
          .from("products")
          .select("is_digital, digital_filename, digital_content_type, digital_size_bytes")
          .eq("id", product.id)
          .maybeSingle();
        if (digital) product = { ...product, ...digital };
      }
      const { data: relatedRows } = await db
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("shop_id", shop.id)
        .eq("status", "active")
        .neq("handle", handle)
        .limit(8);
      const related = listableProducts(relatedRows).slice(0, 4).map((item) => customerProductPrices(item));
      return Response.json({ product, related, shop: shopPayload });
    }
    if (collection) {
      const { data: col } = await db
        .from("collections")
        .select(`*, collection_products(position, products(${PRODUCT_SELECT}))`)
        .eq("shop_id", shop.id)
        .eq("handle", collection)
        .maybeSingle();
      if (col?.collection_products) {
        col.collection_products = col.collection_products.flatMap((row: { products?: unknown }) => {
          const product = Array.isArray(row.products) ? row.products[0] : row.products;
          if (!productHasImage(product as { product_media?: Array<{ src?: string | null }> } | null)) return [];
          return [{ ...row, products: customerProductPrices(product) }];
        });
      }
      return Response.json({ collection: col, shop: shopPayload });
    }
    const page = await listStoreProducts(db, shop.id, { q: q || undefined, offset, sort, collection: group });
    const { data: collections } = await db.from("collections").select("id, title, handle, image_src").eq("shop_id", shop.id);
    const { data: pages } = await db.from("pages").select("id, title, handle").eq("shop_id", shop.id);
    const { data: policies } = await db.from("policies").select("handle, title").eq("shop_id", shop.id);
    const body = {
      shop: shopPayload,
      products: page.products,
      hasMore: page.hasMore,
      collections: collections ?? [],
      pages: pages ?? [],
      policies: policies ?? [],
    };
    return Response.json(body, {
      headers: {
        // Let browsers / CDN keep a short copy so a flaky network still shows products.
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    const err = error as { message?: string };
    if (isMissingRelation(err) || err.message?.includes("schema cache") || err.message?.includes("No shop") || err.message?.includes("Store not found")) {
      return Response.json(
        {
          shop: { name: "Yangaa", brand_color: "#E87B45" },
          products: [],
          collections: [],
          pages: [],
          policies: [],
          error: "Could not load this store. Check your connection and try again.",
        },
        { status: 503 },
      );
    }
    return shopError(err);
  }
}
