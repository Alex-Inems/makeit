import { NextResponse } from "next/server";
import { publicShopError } from "@/lib/shop/guard";
import { createShopReview, listShopReviews, reviewSummary } from "@/lib/shop/engagement";
import { guestCookieOptions, resolveStoreVisitor } from "@/lib/shop/guest";
import { peekStorefrontShop } from "@/lib/shop/shop";

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const reviews = await listShopReviews(shop.id);
    return Response.json({ reviews, summary: reviewSummary(reviews) });
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "This store could not be found." }, { status: 404 });
    const visitor = await resolveStoreVisitor(shop.id);
    const body = await request.json();
    const review = await createShopReview(shop.id, visitor, body);
    const reviews = await listShopReviews(shop.id);
    const res = NextResponse.json({ review, reviews, summary: reviewSummary(reviews) });
    if (visitor.setGuestCookie) res.cookies.set("makeit_guest", visitor.guestToken, guestCookieOptions());
    return res;
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}
