import { NextResponse } from "next/server";
import { publicShopError } from "@/lib/shop/guard";
import { cartCookieName, CART_COOKIE, completeCheckout } from "@/lib/shop/cart";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { digitsOnly, validPhone } from "@/lib/storefront/model";
import { requireCheckoutCustomer } from "@/lib/shop/checkout-auth";
import { CUSTOMER_EMAIL_COOKIE, guestCookieOptions } from "@/lib/shop/guest";
import { normalizeEmail } from "@/lib/shop/customer-auth";
import { checkoutMethodAllowed, isOnlineCheckoutMethod, normalizeMethod, parsePayments, publicPay } from "@/lib/shop/payments";
import { loadShopConnect } from "@/lib/shop/bachs-accounts";
import { startOrderBachsCheckout } from "@/lib/shop/bachs-checkout";
import { shopSlug, shopSlugFromHost } from "@/lib/shop/url";
import { supabaseAdmin } from "@/lib/supabase/admin";

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first_name = parts[0] || "";
  const last_name = parts.slice(1).join(" ") || first_name;
  return { first_name, last_name };
}

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });

    const customer = await requireCheckoutCustomer(shop.id);
    if (!customer) {
      return Response.json({ error: "Sign in to checkout", login_required: true }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as { payment_method?: string; coupon?: string };
    const payment = String(body.payment_method || "transfer").trim();
    const coupon = String(body.coupon || "").trim();
    const db = supabaseAdmin();
    const { data: paySettings } = await db
      .from("shop_settings")
      .select("payments")
      .eq("shop_id", shop.id)
      .maybeSingle();
    const storedPay = parsePayments(paySettings?.payments);
    const connect = await loadShopConnect(shop.id);
    const methodId = normalizeMethod(payment);
    if (!methodId || !checkoutMethodAllowed(payment, storedPay.supported, publicPay(storedPay, connect))) {
      return Response.json({ error: "That payment method is not available for this store." }, { status: 400 });
    }

    const fullName =
      [customer.first_name, customer.last_name].filter(Boolean).join(" ").trim() ||
      String(customer.email || "").split("@")[0] ||
      "Customer";
    const phone = String(customer.phone || "").trim();
    if (!validPhone(phone)) {
      return Response.json(
        { error: "Add a phone number on your account before checkout.", account_required: true },
        { status: 400 },
      );
    }

    const { data: savedAddress } = await db
      .from("customer_addresses")
      .select("address1, address2, city, province, zip, country_code, phone, first_name, last_name")
      .eq("customer_id", customer.id)
      .order("default_address", { ascending: false })
      .limit(1)
      .maybeSingle();

    const address1 =
      String(savedAddress?.address1 || "").trim() ||
      String(shop.city || shop.address1 || "Delivery details on account").trim();
    const names = splitName(
      [savedAddress?.first_name, savedAddress?.last_name].filter(Boolean).join(" ").trim() || fullName,
    );
    const email =
      customer.email || `${digitsOnly(phone)}@orders.${shop.shop_domain}`.toLowerCase();

    const order = await completeCheckout({
      shop,
      email,
      phone: String(savedAddress?.phone || phone).trim(),
      payment_method: payment,
      coupon,
      shipping_address: {
        first_name: names.first_name,
        last_name: names.last_name,
        name: fullName,
        address1,
        address2: String(savedAddress?.address2 || "").trim(),
        city: String(savedAddress?.city || shop.city || "").trim(),
        province: String(savedAddress?.province || "").trim(),
        zip: String(savedAddress?.zip || "").trim(),
        country: String(savedAddress?.country_code || shop.country_code || "NG"),
        phone: String(savedAddress?.phone || phone).trim(),
      },
    });
    let checkout_url = "";
    if (methodId && isOnlineCheckoutMethod(methodId)) {
      const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
      const proto = request.headers.get("x-forwarded-proto") || (host.includes("localhost") || host.includes("lvh.me") ? "http" : "https");
      const origin = host ? `${proto}://${host}` : "";
      const headerSlug = request.headers.get("x-makeit-store")?.trim().toLowerCase() || "";
      const storePath = shopSlugFromHost(host) ? "" : headerSlug ? `/s/${headerSlug}` : `/s/${shopSlug(shop)}`;
      const started = await startOrderBachsCheckout({
        shopId: shop.id,
        orderId: String(order.id),
        origin,
        storePath,
      });
      if (started.ok) checkout_url = started.checkout_url;
    }
    const res = NextResponse.json({ order, checkout_url });
    res.cookies.set(CART_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(cartCookieName(shop.id), "", { path: "/", maxAge: 0 });
    res.cookies.set(CUSTOMER_EMAIL_COOKIE, normalizeEmail(email), {
      ...guestCookieOptions(60 * 60 * 24 * 30),
      httpOnly: true,
    });
    return res;
  } catch (error) {
    console.error("[checkout]", error);
    return publicShopError(error as { message?: string }, "Could not place this order. Try again.");
  }
}
