import { supabaseAdmin } from "@/lib/supabase/admin";
import { type StoreVisitor, visitorFilter } from "@/lib/shop/guest";
import { isMissingRelation } from "@/lib/shop/shop";

export type ReviewRow = {
  id: string;
  author_name: string;
  rating: number;
  title: string | null;
  body: string;
  created_at: string;
};

function clampRating(value: unknown) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n < 1 || n > 5) return null;
  return n;
}

function missingEngagement(error: { message?: string } | null) {
  return (
    isMissingRelation(error) ||
    /schema cache|product_reviews|shop_reviews|product_likes|product_dislikes|product_saves|media_saves/i.test(error?.message || "")
  );
}

function engagementUnavailable() {
  return new Error("This isn’t available yet. Please try again later.");
}

export async function listProductReviews(shopId: string, productId: string, limit = 40) {
  const { data, error } = await supabaseAdmin()
    .from("product_reviews")
    .select("id, author_name, rating, title, body, created_at")
    .eq("shop_id", shopId)
    .eq("product_id", productId)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    if (missingEngagement(error)) return [] as ReviewRow[];
    throw error;
  }
  return (data ?? []) as ReviewRow[];
}

export type ProductReviewRow = ReviewRow & {
  product_id: string;
  product_title: string | null;
};

export async function listAllProductReviews(shopId: string, limit = 40) {
  const { data, error } = await supabaseAdmin()
    .from("product_reviews")
    .select("id, product_id, author_name, rating, title, body, created_at, products(title)")
    .eq("shop_id", shopId)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    if (missingEngagement(error)) return [] as ProductReviewRow[];
    throw error;
  }
  return (data ?? []).map((row) => {
    const product = row.products as { title?: string } | { title?: string }[] | null;
    const title = Array.isArray(product) ? product[0]?.title : product?.title;
    return {
      id: row.id,
      product_id: row.product_id,
      author_name: row.author_name,
      rating: row.rating,
      title: row.title,
      body: row.body,
      created_at: row.created_at,
      product_title: title || null,
    } satisfies ProductReviewRow;
  });
}

export async function listShopReviews(shopId: string, limit = 40) {
  const { data, error } = await supabaseAdmin()
    .from("shop_reviews")
    .select("id, author_name, rating, title, body, created_at")
    .eq("shop_id", shopId)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    if (missingEngagement(error)) return [] as ReviewRow[];
    throw error;
  }
  return (data ?? []) as ReviewRow[];
}

export function reviewSummary(rows: Array<{ rating: number }>) {
  if (!rows.length) return { count: 0, average: 0 };
  const total = rows.reduce((sum, row) => sum + Number(row.rating || 0), 0);
  return { count: rows.length, average: Math.round((total / rows.length) * 10) / 10 };
}

export const REVIEW_COOLDOWN_MS = 48 * 60 * 60 * 1000;

export type ReviewEligibility = {
  can_review: boolean;
  login_required: boolean;
  purchase_required: boolean;
  cooldown_until: string | null;
  reason: string;
};

async function customerHasPaidPurchase(shopId: string, customerId: string, productId?: string) {
  const db = supabaseAdmin();
  const { data: orders, error } = await db
    .from("orders")
    .select("id, order_line_items(product_id)")
    .eq("shop_id", shopId)
    .eq("customer_id", customerId)
    .eq("financial_status", "paid");
  if (error) throw error;
  const rows = orders ?? [];
  if (!rows.length) return false;
  if (!productId) return true;
  return rows.some((order) =>
    (order.order_line_items ?? []).some((line: { product_id?: string | null }) => line.product_id === productId),
  );
}

async function latestReviewAt(shopId: string, customerId: string) {
  const db = supabaseAdmin();
  const [shopRes, productRes] = await Promise.all([
    db
      .from("shop_reviews")
      .select("created_at")
      .eq("shop_id", shopId)
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db
      .from("product_reviews")
      .select("created_at")
      .eq("shop_id", shopId)
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const times = [shopRes.data?.created_at, productRes.data?.created_at]
    .filter(Boolean)
    .map((value) => new Date(String(value)).getTime())
    .filter((n) => Number.isFinite(n));
  if (!times.length) return null;
  return new Date(Math.max(...times)).toISOString();
}

/** Signed-in buyer only; one review per account every 48 hours (shop-wide). */
export async function getReviewEligibility(
  shopId: string,
  customerId: string | null,
  productId?: string,
): Promise<ReviewEligibility> {
  if (!customerId) {
    return {
      can_review: false,
      login_required: true,
      purchase_required: false,
      cooldown_until: null,
      reason: "Sign in to leave a review.",
    };
  }
  const bought = await customerHasPaidPurchase(shopId, customerId, productId);
  if (!bought) {
    return {
      can_review: false,
      login_required: false,
      purchase_required: true,
      cooldown_until: null,
      reason: productId
        ? "Only customers who bought this product can review it."
        : "Only customers who have bought from this store can leave a review.",
    };
  }
  const lastAt = await latestReviewAt(shopId, customerId);
  if (lastAt) {
    const unlock = new Date(lastAt).getTime() + REVIEW_COOLDOWN_MS;
    if (Date.now() < unlock) {
      return {
        can_review: false,
        login_required: false,
        purchase_required: false,
        cooldown_until: new Date(unlock).toISOString(),
        reason: "You can post another review after 48 hours.",
      };
    }
  }
  return {
    can_review: true,
    login_required: false,
    purchase_required: false,
    cooldown_until: null,
    reason: "",
  };
}

async function assertReviewAllowed(shopId: string, customerId: string | null, productId?: string) {
  const eligibility = await getReviewEligibility(shopId, customerId, productId);
  if (!eligibility.can_review) {
    const err = new Error(eligibility.reason) as Error & { status?: number; eligibility?: ReviewEligibility };
    err.status = eligibility.login_required ? 401 : 403;
    err.eligibility = eligibility;
    throw err;
  }
}

export async function createProductReview(
  shopId: string,
  productId: string,
  visitor: StoreVisitor,
  input: { author_name?: string; author_email?: string; rating?: unknown; title?: string; body?: string },
) {
  await assertReviewAllowed(shopId, visitor.customerId, productId);
  const rating = clampRating(input.rating);
  const author_name = String(input.author_name || "").trim().slice(0, 80);
  const body = String(input.body || "").trim().slice(0, 2000);
  if (!rating) throw new Error("Pick a rating from 1 to 5");
  if (!author_name) throw new Error("Enter your name");
  if (body.length < 3) throw new Error("Write a short review");

  const { data: product } = await supabaseAdmin()
    .from("products")
    .select("id")
    .eq("id", productId)
    .eq("shop_id", shopId)
    .maybeSingle();
  if (!product) throw new Error("Product not found");

  const { data, error } = await supabaseAdmin()
    .from("product_reviews")
    .insert({
      shop_id: shopId,
      product_id: productId,
      customer_id: visitor.customerId,
      guest_token: null,
      author_name,
      author_email: String(input.author_email || "").trim().toLowerCase().slice(0, 160) || null,
      rating,
      title: String(input.title || "").trim().slice(0, 120) || null,
      body,
      status: "published",
    })
    .select("id, author_name, rating, title, body, created_at")
    .single();
  if (error) {
    if (missingEngagement(error)) throw engagementUnavailable();
    throw error;
  }
  return data as ReviewRow;
}

export async function createShopReview(
  shopId: string,
  visitor: StoreVisitor,
  input: { author_name?: string; author_email?: string; rating?: unknown; title?: string; body?: string },
) {
  await assertReviewAllowed(shopId, visitor.customerId);
  const rating = clampRating(input.rating);
  const author_name = String(input.author_name || "").trim().slice(0, 80);
  const body = String(input.body || "").trim().slice(0, 2000);
  if (!rating) throw new Error("Pick a rating from 1 to 5");
  if (!author_name) throw new Error("Enter your name");
  if (body.length < 3) throw new Error("Write a short review");

  const { data, error } = await supabaseAdmin()
    .from("shop_reviews")
    .insert({
      shop_id: shopId,
      customer_id: visitor.customerId,
      guest_token: null,
      author_name,
      author_email: String(input.author_email || "").trim().toLowerCase().slice(0, 160) || null,
      rating,
      title: String(input.title || "").trim().slice(0, 120) || null,
      body,
      status: "published",
    })
    .select("id, author_name, rating, title, body, created_at")
    .single();
  if (error) {
    if (missingEngagement(error)) throw engagementUnavailable();
    throw error;
  }
  return data as ReviewRow;
}

export async function productEngagement(shopId: string, productId: string, visitor: StoreVisitor) {
  const empty = {
    like_count: 0,
    dislike_count: 0,
    liked: false,
    disliked: false,
    saved: false,
    saved_media_ids: [] as string[],
  };
  const db = supabaseAdmin();
  const filter = visitorFilter(visitor);
  const [likeCountRes, dislikeCountRes, likedRes, dislikedRes, savedRes, mediaRes] = await Promise.all([
    db.from("product_likes").select("id", { count: "exact", head: true }).eq("product_id", productId),
    db.from("product_dislikes").select("id", { count: "exact", head: true }).eq("product_id", productId),
    db.from("product_likes").select("id").eq("shop_id", shopId).eq("product_id", productId).eq(filter.column, filter.value).maybeSingle(),
    db.from("product_dislikes").select("id").eq("shop_id", shopId).eq("product_id", productId).eq(filter.column, filter.value).maybeSingle(),
    db.from("product_saves").select("id").eq("shop_id", shopId).eq("product_id", productId).eq(filter.column, filter.value).maybeSingle(),
    db.from("media_saves").select("media_id").eq("shop_id", shopId).eq("product_id", productId).eq(filter.column, filter.value),
  ]);
  if (
    missingEngagement(likeCountRes.error) ||
    missingEngagement(dislikeCountRes.error) ||
    missingEngagement(likedRes.error) ||
    missingEngagement(dislikedRes.error) ||
    missingEngagement(savedRes.error) ||
    missingEngagement(mediaRes.error)
  ) {
    // Likes may exist before dislikes table is migrated.
    if (!missingEngagement(likeCountRes.error) && !missingEngagement(likedRes.error)) {
      return {
        ...empty,
        like_count: likeCountRes.count ?? 0,
        liked: Boolean(likedRes.data?.id),
        saved: Boolean(savedRes.data?.id),
        saved_media_ids: (mediaRes.data ?? []).map((row) => row.media_id as string),
      };
    }
    return empty;
  }
  return {
    like_count: likeCountRes.count ?? 0,
    dislike_count: dislikeCountRes.count ?? 0,
    liked: Boolean(likedRes.data?.id),
    disliked: Boolean(dislikedRes.data?.id),
    saved: Boolean(savedRes.data?.id),
    saved_media_ids: (mediaRes.data ?? []).map((row) => row.media_id as string),
  };
}

/** Toggle like on/off. Clears thumbs down if liking. */
export async function toggleProductLike(shopId: string, productId: string, visitor: StoreVisitor) {
  const db = supabaseAdmin();
  const filter = visitorFilter(visitor);
  const { data: existing } = await db
    .from("product_likes")
    .select("id")
    .eq("shop_id", shopId)
    .eq("product_id", productId)
    .eq(filter.column, filter.value)
    .maybeSingle();

  if (existing?.id) {
    await db.from("product_likes").delete().eq("id", existing.id);
    return productEngagement(shopId, productId, visitor);
  }

  await db
    .from("product_dislikes")
    .delete()
    .eq("shop_id", shopId)
    .eq("product_id", productId)
    .eq(filter.column, filter.value);

  const { error } = await db.from("product_likes").insert({
    shop_id: shopId,
    product_id: productId,
    customer_id: visitor.customerId,
    guest_token: visitor.customerId ? null : visitor.guestToken,
  });
  if (error) {
    if (missingEngagement(error)) throw engagementUnavailable();
    if (/duplicate|unique/i.test(error.message || "")) return productEngagement(shopId, productId, visitor);
    throw error;
  }
  return productEngagement(shopId, productId, visitor);
}

/** Toggle thumbs down on/off. Clears like if disliking. */
export async function toggleProductDislike(shopId: string, productId: string, visitor: StoreVisitor) {
  const db = supabaseAdmin();
  const filter = visitorFilter(visitor);
  const { data: existing } = await db
    .from("product_dislikes")
    .select("id")
    .eq("shop_id", shopId)
    .eq("product_id", productId)
    .eq(filter.column, filter.value)
    .maybeSingle();

  if (existing?.id) {
    await db.from("product_dislikes").delete().eq("id", existing.id);
    return productEngagement(shopId, productId, visitor);
  }

  await db
    .from("product_likes")
    .delete()
    .eq("shop_id", shopId)
    .eq("product_id", productId)
    .eq(filter.column, filter.value);

  const { error } = await db.from("product_dislikes").insert({
    shop_id: shopId,
    product_id: productId,
    customer_id: visitor.customerId,
    guest_token: visitor.customerId ? null : visitor.guestToken,
  });
  if (error) {
    if (missingEngagement(error)) throw engagementUnavailable();
    if (/duplicate|unique/i.test(error.message || "")) return productEngagement(shopId, productId, visitor);
    throw error;
  }
  return productEngagement(shopId, productId, visitor);
}

export async function addProductLike(shopId: string, productId: string, visitor: StoreVisitor) {
  return toggleProductLike(shopId, productId, visitor);
}

export async function addProductDislike(shopId: string, productId: string, visitor: StoreVisitor) {
  return toggleProductDislike(shopId, productId, visitor);
}

export async function toggleProductSave(shopId: string, productId: string, visitor: StoreVisitor) {
  const db = supabaseAdmin();
  const filter = visitorFilter(visitor);
  const { data: existing } = await db
    .from("product_saves")
    .select("id")
    .eq("shop_id", shopId)
    .eq("product_id", productId)
    .eq(filter.column, filter.value)
    .maybeSingle();

  if (existing?.id) {
    await db.from("product_saves").delete().eq("id", existing.id);
  } else {
    const { error } = await db.from("product_saves").insert({
      shop_id: shopId,
      product_id: productId,
      customer_id: visitor.customerId,
      guest_token: visitor.customerId ? null : visitor.guestToken,
    });
    if (error) {
      if (missingEngagement(error)) throw engagementUnavailable();
      throw error;
    }
  }
  return productEngagement(shopId, productId, visitor);
}

export async function toggleMediaSave(shopId: string, mediaId: string, visitor: StoreVisitor) {
  const db = supabaseAdmin();
  const { data: media } = await db.from("product_media").select("id, product_id").eq("id", mediaId).maybeSingle();
  if (!media?.product_id) throw new Error("Image not found");
  const productId = media.product_id as string;
  const { data: product } = await db.from("products").select("id").eq("id", productId).eq("shop_id", shopId).maybeSingle();
  if (!product) throw new Error("Image not found");

  const filter = visitorFilter(visitor);
  const { data: existing } = await db
    .from("media_saves")
    .select("id")
    .eq("shop_id", shopId)
    .eq("media_id", mediaId)
    .eq(filter.column, filter.value)
    .maybeSingle();

  if (existing?.id) {
    await db.from("media_saves").delete().eq("id", existing.id);
  } else {
    const { error } = await db.from("media_saves").insert({
      shop_id: shopId,
      media_id: mediaId,
      product_id: productId,
      customer_id: visitor.customerId,
      guest_token: visitor.customerId ? null : visitor.guestToken,
    });
    if (error) {
      if (missingEngagement(error)) throw engagementUnavailable();
      throw error;
    }
  }
  return productEngagement(shopId, productId, visitor);
}

export async function listSavedProducts(shopId: string, visitor: StoreVisitor) {
  const filter = visitorFilter(visitor);
  const { data, error } = await supabaseAdmin()
    .from("product_saves")
    .select("product_id, created_at")
    .eq("shop_id", shopId)
    .eq(filter.column, filter.value)
    .order("created_at", { ascending: false });
  if (error) {
    if (missingEngagement(error)) return [];
    throw error;
  }
  return data ?? [];
}

export async function listSavedMedia(shopId: string, visitor: StoreVisitor) {
  const filter = visitorFilter(visitor);
  const { data, error } = await supabaseAdmin()
    .from("media_saves")
    .select("media_id, product_id, created_at, product_media(id, src, alt, position), products(handle, title)")
    .eq("shop_id", shopId)
    .eq(filter.column, filter.value)
    .order("created_at", { ascending: false });
  if (error) {
    if (missingEngagement(error)) return [];
    throw error;
  }
  return data ?? [];
}
