import { NextResponse } from "next/server";
import { publicShopError } from "@/lib/shop/guard";
import {
  listSavedMedia,
  listSavedProducts,
  productEngagement,
  toggleMediaSave,
  toggleProductDislike,
  toggleProductLike,
  toggleProductSave,
} from "@/lib/shop/engagement";
import { guestCookieOptions, resolveStoreVisitor } from "@/lib/shop/guest";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { PRODUCT_SELECT } from "@/lib/storefront/model";
import { supabaseAdmin } from "@/lib/supabase/admin";

function withGuestCookie(res: NextResponse, visitor: { setGuestCookie: boolean; guestToken: string }) {
  if (visitor.setGuestCookie) res.cookies.set("makeit_guest", visitor.guestToken, guestCookieOptions());
  return res;
}

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "This store could not be found." }, { status: 404 });
    const visitor = await resolveStoreVisitor(shop.id);
    const url = new URL(request.url);
    const productId = url.searchParams.get("product_id");
    if (productId) {
      const engagement = await productEngagement(shop.id, productId, visitor);
      return withGuestCookie(NextResponse.json(engagement), visitor);
    }

    const savedRows = await listSavedProducts(shop.id, visitor);
    const productIds = savedRows.map((row) => row.product_id as string);
    let products: unknown[] = [];
    if (productIds.length) {
      const { data } = await supabaseAdmin()
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("shop_id", shop.id)
        .eq("status", "active")
        .in("id", productIds);
      const order = new Map(productIds.map((id, index) => [id, index]));
      products = (data ?? []).slice().sort((a, b) => (order.get(a.id as string) ?? 0) - (order.get(b.id as string) ?? 0));
    }
    const media = await listSavedMedia(shop.id, visitor);
    return withGuestCookie(NextResponse.json({ products, media }), visitor);
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "This store could not be found." }, { status: 404 });
    const visitor = await resolveStoreVisitor(shop.id);
    const body = (await request.json()) as { action?: string; product_id?: string; media_id?: string };
    const action = String(body.action || "");

    if (action === "like" && body.product_id) {
      const engagement = await toggleProductLike(shop.id, body.product_id, visitor);
      return withGuestCookie(NextResponse.json(engagement), visitor);
    }
    if (action === "dislike" && body.product_id) {
      const engagement = await toggleProductDislike(shop.id, body.product_id, visitor);
      return withGuestCookie(NextResponse.json(engagement), visitor);
    }
    if (action === "save_product" && body.product_id) {
      const engagement = await toggleProductSave(shop.id, body.product_id, visitor);
      return withGuestCookie(NextResponse.json(engagement), visitor);
    }
    if (action === "save_media" && body.media_id) {
      const engagement = await toggleMediaSave(shop.id, body.media_id, visitor);
      return withGuestCookie(NextResponse.json(engagement), visitor);
    }
    return Response.json({ error: "Please try that again." }, { status: 400 });
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}
