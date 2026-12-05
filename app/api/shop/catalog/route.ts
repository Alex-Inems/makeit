import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError } from "@/lib/shop/guard";
import { peekStorefrontShop, publicShop, isMissingRelation } from "@/lib/shop/shop";
import { getShopTheme } from "@/lib/themes/load";
import { publicTheme } from "@/lib/themes/presets";

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const { searchParams } = new URL(request.url);
    const handle = searchParams.get("handle");
    const collection = searchParams.get("collection");
    const q = searchParams.get("q");
    const db = supabaseAdmin();
    if (handle) {
      const { data, error } = await db
        .from("products")
        .select("*, product_variants(*), product_media(*), product_options(*, product_option_values(*))")
        .eq("shop_id", shop.id)
        .eq("handle", handle)
        .eq("status", "active")
        .maybeSingle();
      if (error) return shopError(error);
      return Response.json({ product: data, shop: publicShop(shop) });
    }
    if (collection) {
      const { data: col } = await db
        .from("collections")
        .select("*, collection_products(position, products(*, product_variants(*), product_media(*)))")
        .eq("shop_id", shop.id)
        .eq("handle", collection)
        .maybeSingle();
      return Response.json({ collection: col, shop: publicShop(shop) });
    }
    let query = db
      .from("products")
      .select("*, product_variants(*), product_media(*)")
      .eq("shop_id", shop.id)
      .eq("status", "active")
      .order("title");
    if (q) query = query.ilike("title", `%${q}%`);
    const { data: products, error } = await query;
    if (error) return shopError(error);
    const { data: collections } = await db.from("collections").select("id, title, handle").eq("shop_id", shop.id);
    const { data: pages } = await db.from("pages").select("id, title, handle").eq("shop_id", shop.id);
    const { data: menus } = await db
      .from("menus")
      .select("handle, title, menu_items(title, url, position)")
      .eq("shop_id", shop.id);
    const { data: policies } = await db.from("policies").select("handle, title").eq("shop_id", shop.id);
    const theme = await getShopTheme(shop.id, searchParams.get("preview_theme_id") || request.headers.get("x-makeit-preview-theme"), shop.brand_color);
    return Response.json({
      shop: publicShop(shop),
      products: products ?? [],
      collections: collections ?? [],
      pages: pages ?? [],
      menus: menus ?? [],
      policies: policies ?? [],
      theme: publicTheme(theme),
    });
  } catch (error) {
    const err = error as { message?: string };
    if (isMissingRelation(err) || err.message?.includes("schema cache") || err.message?.includes("No shop") || err.message?.includes("Store not found")) {
      return Response.json({
        shop: { name: "MAKEIT", brand_color: "#b08956" },
        products: [],
        collections: [],
        pages: [],
        menus: [],
        policies: [],
        error: "Commerce tables are missing. Run the MAKEIT SQL migrations in the editor.",
      });
    }
    return shopError(err);
  }
}
