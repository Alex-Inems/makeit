import { NextResponse } from "next/server";
import { getAccount } from "@/lib/auth/account";
import { requireAdmin, shopError } from "@/lib/shop/guard";
import { assertCanCreateSellMode, openSellModeSlot, sellModesOwnedByAccount } from "@/lib/shop/account-shops";
import { deleteOwnedShop } from "@/lib/shop/delete-shop";
import { parseSellMode } from "@/lib/shop/onboarding";
import { getShop, isMissingRelation, listShopsForAccount } from "@/lib/shop/shop";
import { provisionShop } from "@/lib/shop/provision";
import { SHOP_COOKIE } from "@/lib/auth/constants";
import { clearShopCookie, shopCookie } from "@/lib/auth/session";
import { consented } from "@/lib/shop/policies";
import { incomingHost } from "@/lib/shop/url";
import { digitsOnly } from "@/lib/storefront/model";
import { isMerchantEmail } from "@/lib/shop/bachs-accounts";

export const maxDuration = 180;

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const account = await getAccount();
  if (!account) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const [shops, slots] = await Promise.all([listShopsForAccount(account.id), sellModesOwnedByAccount(account.id)]);
    const modeById = new Map<string, "digital" | "store">();
    if (slots.store) modeById.set(slots.store, "store");
    if (slots.digital) modeById.set(slots.digital, "digital");
    const enriched = shops.map((shop) => ({
      ...shop,
      sell_mode: modeById.get(shop.id) || ("store" as const),
    }));
    let currentId: string | null = null;
    try {
      currentId = shops.length ? (await getShop()).id : null;
    } catch {
      currentId = shops[0]?.id ?? null;
    }
    return Response.json({
      shops: enriched,
      currentId,
      account,
      slots: {
        store: slots.store,
        digital: slots.digital,
        open: openSellModeSlot(slots),
      },
    });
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
    const phoneDigits = digitsOnly(phone);
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      return Response.json({ error: "Enter a valid WhatsApp number" }, { status: 400 });
    }
    if (!consented(body.policies_consent)) {
      return Response.json({ error: "Confirm the store policies to continue" }, { status: 400 });
    }
    const slots = await sellModesOwnedByAccount(account.id);
    const requested = body.sell_mode ? parseSellMode(body.sell_mode) : openSellModeSlot(slots);
    if (!requested) {
      return Response.json(
        { error: "You already have two shops on this account." },
        { status: 409 },
      );
    }
    await assertCanCreateSellMode(account.id, requested);

    const typedEmail = String(body.email || "").trim().toLowerCase();
    if (typedEmail && !isMerchantEmail(typedEmail)) {
      return Response.json(
        { error: "Use the store owner's own email. Test addresses and Yangaa addresses cannot take payouts." },
        { status: 400 },
      );
    }
    const shop = await provisionShop({
      name,
      email: typedEmail || account.email,
      city: body.city,
      currency: body.currency,
      country_code: body.country_code,
      industry: body.industry,
      sell_mode: requested,
      accountId: account.id,
      firstName: account.first_name,
      host: incomingHost(request.headers),
      phone,
      policiesConsent: true,
      brand_color: body.brand_color,
    });
    const host = incomingHost(request.headers);
    const res = NextResponse.json({ shop, sell_mode: requested }, { status: 201 });
    res.cookies.set(SHOP_COOKIE, shop.id, shopCookie(host));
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
  const host = incomingHost(request.headers);
  const res = NextResponse.json({ ok: true, id });
  res.cookies.set(SHOP_COOKIE, id, shopCookie(host));
  return res;
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const account = await getAccount();
  if (!account) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = (await request.json().catch(() => ({}))) as { id?: string; confirm?: string };
    let shopId = String(body.id || "").trim();
    let shopName = "";
    try {
      const current = await getShop();
      if (!shopId) shopId = current.id;
      shopName = current.name;
    } catch {
      /* id may be provided */
    }
    if (!shopId) return Response.json({ error: "No store to delete" }, { status: 400 });

    const shops = await listShopsForAccount(account.id);
    const target = shops.find((shop) => shop.id === shopId);
    if (!target) return Response.json({ error: "Store not found" }, { status: 404 });
    shopName = target.name || shopName;

    const confirm = String(body.confirm || "").trim();
    if (confirm.toLowerCase() !== "delete" && confirm !== shopName) {
      return Response.json(
        { error: `Type DELETE or the shop name (“${shopName}”) to confirm.` },
        { status: 400 },
      );
    }

    const { remainingShopIds } = await deleteOwnedShop(account.id, shopId);
    const res = NextResponse.json({
      ok: true,
      deleted_shop_id: shopId,
      remaining: remainingShopIds.length,
    });
    const host = incomingHost(request.headers);
    if (remainingShopIds[0]) {
      res.cookies.set(SHOP_COOKIE, remainingShopIds[0], shopCookie(host));
    } else {
      const cleared = clearShopCookie(host);
      res.cookies.set(cleared.name, cleared.value, cleared.options);
    }
    return res;
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
