import { NextResponse } from "next/server";
import { getAccount } from "@/lib/auth/account";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { getShop, isMissingRelation, listShopsForAccount } from "@/lib/shop/shop";
import { provisionShop } from "@/lib/shop/provision";
import { SHOP_COOKIE } from "@/lib/auth/constants";
import { shopCookie } from "@/lib/auth/session";
import { consented } from "@/lib/shop/policies";
import { incomingHost } from "@/lib/shop/url";
import { validPhone } from "@/lib/storefront/model";

export const maxDuration = 180;

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const account = await getAccount();
  if (!account) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const shops = await listShopsForAccount(account.id);
    let currentId: string | null = null;
    try {
      currentId = shops.length ? (await getShop()).id : null;
    } catch {
      currentId = shops[0]?.id ?? null;
    }
    return Response.json({ shops, currentId, account });
  } catch (error) {
    const err = error as { message?: string };
    if (isMissingRelation(err) || err.message?.includes("schema cache")) {
      return Response.json({ shops: [], currentId: null, error: "Commerce tables are missing. Run the MAKEIT SQL migrations in the editor." }, { status: 503 });
    }
    return shopError(err);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const account = await getAccount();
  if (!account) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    if (!name) return Response.json({ error: "Store name is required" }, { status: 400 });
    const phone = String(body.phone || "").trim();
    if (!validPhone(phone)) return Response.json({ error: "Enter a valid WhatsApp number" }, { status: 400 });
    if (!consented(body.policies_consent)) {
      return Response.json({ error: "Confirm the store policies to continue" }, { status: 400 });
    }
    const shop = await provisionShop({
      name,
      email: String(body.email || "").trim() || account.email,
      city: body.city,
      currency: body.currency,
      country_code: body.country_code,
      industry: body.industry,
      accountId: account.id,
      firstName: account.first_name,
      host: incomingHost(request.headers),
      phone,
      policiesConsent: true,
      brand_color: body.brand_color,
    });
    const res = NextResponse.json({ shop }, { status: 201 });
    res.cookies.set(SHOP_COOKIE, shop.id, shopCookie());
    return res;
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const account = await getAccount();
  if (!account) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const id = String(body.id || "");
  if (!id) return Response.json({ error: "Missing shop" }, { status: 400 });
  const shops = await listShopsForAccount(account.id);
  if (!shops.some((shop) => shop.id === id)) {
    return Response.json({ error: "Store not found" }, { status: 404 });
  }
  const res = NextResponse.json({ ok: true, id });
  res.cookies.set(SHOP_COOKIE, id, shopCookie());
  return res;
}
