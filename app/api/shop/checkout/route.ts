import { NextResponse } from "next/server";
import { shopError } from "@/lib/shop/guard";
import { cartCookieName, CART_COOKIE, completeCheckout } from "@/lib/shop/cart";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { digitsOnly, validPhone } from "@/lib/storefront/model";
import { requireCheckoutCustomer } from "@/lib/shop/checkout-auth";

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
      return Response.json(
        { error: "Sign in to checkout", login_required: true },
        { status: 401 },
      );
    }

    const body = await request.json();
    const fullName =
      String(body.full_name || `${body.first_name || ""} ${body.last_name || ""}`).trim() ||
      [customer.first_name, customer.last_name].filter(Boolean).join(" ").trim() ||
      "Customer";
    const phone = String(body.phone || customer.phone || "").trim();
    const address = String(body.address || body.address1 || "").trim();
    const payment = String(body.payment_method || "transfer").trim();
    if (!fullName) return Response.json({ error: "Name is required" }, { status: 400 });
    if (!validPhone(phone)) return Response.json({ error: "Enter a valid phone number" }, { status: 400 });
    if (!address) return Response.json({ error: "Address is required" }, { status: 400 });
    const names = splitName(fullName);
    const email = customer.email || String(body.email || "").trim().toLowerCase() || `${digitsOnly(phone)}@orders.${shop.shop_domain}`.toLowerCase();
    const order = await completeCheckout({
      shop,
      email,
      phone,
      payment_method: payment,
      shipping_address: {
        first_name: names.first_name,
        last_name: names.last_name,
        name: fullName,
        address1: address,
        address2: "",
        city: String(body.city || shop.city || "").trim(),
        province: String(body.province || "").trim(),
        zip: String(body.zip || "").trim(),
        country: String(body.country || shop.country_code || "NG"),
        phone,
      },
    });
    const res = NextResponse.json({ order });
    res.cookies.set(CART_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(cartCookieName(shop.id), "", { path: "/", maxAge: 0 });
    res.cookies.set("makeit_customer_email", email, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error) {
    return shopError(error as { message?: string });
  }
}
