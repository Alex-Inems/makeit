import { NextResponse } from "next/server";
import { publicShopError } from "@/lib/shop/guard";
import { createProductReview, listProductReviews, reviewSummary } from "@/lib/shop/engagement";
import { guestCookieOptions, resolveStoreVisitor } from "@/lib/shop/guest";
import { peekStorefrontShop } from "@/lib/shop/shop";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const { id } = await ctx.params;
    const reviews = await listProductReviews(shop.id, id);
    return Response.json({ reviews, summary: reviewSummary(reviews) });
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}

export async function POST(request: Request, ctx: Ctx) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "This store could not be found." }, { status: 404 });
    const { id } = await ctx.params;
    const visitor = await resolveStoreVisitor(shop.id);
    const body = await request.json();
    const review = await createProductReview(shop.id, id, visitor, body);
    const reviews = await listProductReviews(shop.id, id);
    const res = NextResponse.json({ review, reviews, summary: reviewSummary(reviews) });
    if (visitor.setGuestCookie) res.cookies.set("makeit_guest", visitor.guestToken, guestCookieOptions());
    return res;
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}
