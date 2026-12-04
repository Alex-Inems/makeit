import { NextResponse } from "next/server";
import { shopError } from "@/lib/shop/guard";
import { cartCookieName, CART_COOKIE, completeCheckout } from "@/lib/shop/cart";
import { peekStorefrontShop } from "@/lib/shop/shop";

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const body = await request.json();
    const order = await completeCheckout({
      shop,
      email: String(body.email || "").trim(),
      phone: body.phone,
      shipping_address: {
        first_name: body.first_name || "",
        last_name: body.last_name || "",
        address1: body.address1 || "",
        address2: body.address2 || "",
        city: body.city || "",
        province: body.province || "",
        zip: body.zip || "",
        country: body.country || "NG",
        phone: body.phone || "",
      },
    });
    const res = NextResponse.json({ order });
    res.cookies.set(CART_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(cartCookieName(shop.id), "", { path: "/", maxAge: 0 });
    res.cookies.set("makeit_customer_email", String(body.email || "").trim().toLowerCase(), {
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
