import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { publicShopError, shopError } from "@/lib/shop/guard";
import { peekStorefrontShop, isMissingRelation } from "@/lib/shop/shop";
import { guestCookieOptions, resolveStoreVisitor } from "@/lib/shop/guest";
import { normalizeVisitPath } from "@/lib/shop/visit-path";

export async function POST(request: Request) {
  try {
    const consent = /(?:^|;\s*)yangaa_cookies=all(?:;|$)/.test(request.headers.get("cookie") || "");
    if (!consent) return Response.json({ recorded: false, reason: "consent" });
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as { path?: string };
    const path = normalizeVisitPath(body.path);
    const visitor = await resolveStoreVisitor(shop.id);
    const db = supabaseAdmin();
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);

    let query = db
      .from("shop_visits")
      .select("id")
      .eq("shop_id", shop.id)
      .eq("path", path)
      .gte("created_at", since.toISOString())
      .limit(1);
    if (visitor.customerId) query = query.eq("customer_id", visitor.customerId);
    else query = query.eq("guest_token", visitor.guestToken);

    const { data: existingRows, error: existingError } = await query;
    if (existingError && isMissingRelation(existingError)) {
      return Response.json({ recorded: false, reason: "visits_unavailable" });
    }
    if (existingError) return shopError(existingError);
    const existing = existingRows?.[0] ?? null;

    if (!existing) {
      const { error } = await db.from("shop_visits").insert({
        shop_id: shop.id,
        guest_token: visitor.guestToken,
        customer_id: visitor.customerId,
        path,
      });
      if (error && isMissingRelation(error)) {
        return Response.json({ recorded: false, reason: "visits_unavailable" });
      }
      if (error) return shopError(error);
    }

    const res = NextResponse.json({ recorded: !existing, ok: true, path });
    if (visitor.setGuestCookie) {
      res.cookies.set("makeit_guest", visitor.guestToken, guestCookieOptions());
    }
    return res;
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}
