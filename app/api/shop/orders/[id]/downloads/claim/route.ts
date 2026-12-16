import { NextResponse } from "next/server";
import { publicShopError } from "@/lib/shop/guard";
import { listPaidDigitalDownloads } from "@/lib/shop/digital";
import { CUSTOMER_EMAIL_COOKIE, guestCookieOptions } from "@/lib/shop/guest";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { normalizeEmail } from "@/lib/shop/customer-auth";

const recent = new Map<string, number>();

function throttled(key: string) {
  const now = Date.now();
  const last = recent.get(key) || 0;
  if (now - last < 1500) return true;
  recent.set(key, now);
  if (recent.size > 500) {
    for (const [entry, at] of recent) {
      if (now - at > 60_000) recent.delete(entry);
    }
  }
  return false;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as { email?: string };
    const email = normalizeEmail(String(body.email || ""));
    if (!email.includes("@")) {
      return Response.json({ error: "Enter the email you used at checkout." }, { status: 400 });
    }
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (throttled(`${shop.id}:${id}:${ip}`)) {
      return Response.json({ error: "Wait a moment and try again." }, { status: 429 });
    }

    const result = await listPaidDigitalDownloads(id, shop.id, email);
    if (!result.items.length && !result.paid) {
      return Response.json({ error: "No downloads for that email on this order." }, { status: 404 });
    }
    if (!result.paid) {
      return Response.json({ error: "This order is not paid yet.", paid: false, items: [] }, { status: 402 });
    }

    const res = NextResponse.json(result);
    res.cookies.set(CUSTOMER_EMAIL_COOKIE, email, {
      ...guestCookieOptions(60 * 60 * 24 * 30),
      httpOnly: true,
    });
    return res;
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}
