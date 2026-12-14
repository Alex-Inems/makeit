import { NextResponse } from "next/server";
import { publicShopError } from "@/lib/shop/guard";
import {
  createShopReview,
  getReviewEligibility,
  listShopReviews,
  reviewSummary,
} from "@/lib/shop/engagement";
import { requireCheckoutCustomer } from "@/lib/shop/checkout-auth";
import { ensureGuestToken, guestCookieOptions } from "@/lib/shop/guest";
import { peekStorefrontShop } from "@/lib/shop/shop";

function reviewError(error: unknown) {
  const err = error as { message?: string; status?: number; eligibility?: unknown };
  if (err?.status === 401 || err?.status === 403) {
    return Response.json(
      { error: err.message || "Not allowed to review", eligibility: err.eligibility ?? null },
      { status: err.status },
    );
  }
  return publicShopError(err);
}

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const customer = await requireCheckoutCustomer(shop.id);
    const [reviews, eligibility] = await Promise.all([
      listShopReviews(shop.id),
      getReviewEligibility(shop.id, customer?.id ?? null),
    ]);
    return Response.json({ reviews, summary: reviewSummary(reviews), eligibility });
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "This store could not be found." }, { status: 404 });
    const customer = await requireCheckoutCustomer(shop.id);
    const guest = await ensureGuestToken();
    const visitor = {
      guestToken: guest.token,
      customerId: customer?.id ?? null,
      setGuestCookie: guest.created,
    };
    const body = await request.json();
    const review = await createShopReview(shop.id, visitor, body);
    const [reviews, eligibility] = await Promise.all([
      listShopReviews(shop.id),
      getReviewEligibility(shop.id, visitor.customerId),
    ]);
    const res = NextResponse.json({ review, reviews, summary: reviewSummary(reviews), eligibility });
    if (visitor.setGuestCookie) res.cookies.set("makeit_guest", visitor.guestToken, guestCookieOptions());
    return res;
  } catch (error) {
    return reviewError(error);
  }
}
