import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError, publicShopError } from "@/lib/shop/guard";
import { peekStorefrontShop } from "@/lib/shop/shop";
import {
  customerAccountsEnabled,
  hashPassword,
  normalizeEmail,
  verifyPassword,
} from "@/lib/shop/customer-auth";
import { CUSTOMER_EMAIL_COOKIE, guestCookieOptions, resolveStoreVisitor } from "@/lib/shop/guest";

function emailCookie(maxAge = 60 * 60 * 24 * 90) {
  return { path: "/", httpOnly: true, sameSite: "lax" as const, maxAge };
}

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const db = supabaseAdmin();
    const { data: settings } = await db.from("shop_settings").select("customer_accounts").eq("shop_id", shop.id).maybeSingle();
    const accountsEnabled = customerAccountsEnabled(settings);
    const email = (await cookies()).get(CUSTOMER_EMAIL_COOKIE)?.value;
    if (!email) return Response.json({ customer: null, orders: [], accountsEnabled });
    const { data: customer } = await db
      .from("customers")
      .select("id, email, first_name, last_name, phone, orders_count, total_spent")
      .eq("shop_id", shop.id)
      .eq("email", normalizeEmail(email))
      .maybeSingle();
    if (!customer) return Response.json({ customer: null, orders: [], accountsEnabled });
    const { data: orders } = await db
      .from("orders")
      .select("id, name, total_price, financial_status, fulfillment_status, created_at")
      .eq("shop_id", shop.id)
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false });
    return Response.json({ customer, orders: orders ?? [], accountsEnabled });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const db = supabaseAdmin();
    const { data: settings } = await db.from("shop_settings").select("customer_accounts").eq("shop_id", shop.id).maybeSingle();
    const body = await request.json();
    const action = String(body.action || "login").toLowerCase();
    const email = normalizeEmail(String(body.email || ""));
    const password = String(body.password || "");
    const firstName = String(body.first_name || "").trim();
    const lastName = String(body.last_name || "").trim();
    const phone = String(body.phone || "").trim();

    if (!email || !email.includes("@")) {
      return publicShopError({ message: "Enter a valid email" });
    }

    if (action === "register") {
      if (!customerAccountsEnabled(settings)) {
        return publicShopError({ message: "This store is not accepting new accounts right now" });
      }
      if (password.length < 6) {
        return publicShopError({ message: "Password must be at least 6 characters" });
      }
      const { data: existing } = await db.from("customers").select("id, password_hash").eq("shop_id", shop.id).eq("email", email).maybeSingle();
      if (existing?.password_hash) {
        return publicShopError({ message: "An account with that email already exists. Sign in instead." });
      }
      const visitor = await resolveStoreVisitor(shop.id);
      const payload = {
        shop_id: shop.id,
        email,
        first_name: firstName || null,
        last_name: lastName || null,
        phone: phone || null,
        password_hash: hashPassword(password),
        state: "enabled",
        updated_at: new Date().toISOString(),
      };
      const { data: customer, error } = existing
        ? await db.from("customers").update(payload).eq("id", existing.id).select("id, email, first_name, last_name, phone").single()
        : await db.from("customers").insert(payload).select("id, email, first_name, last_name, phone").single();
      if (error) return shopError(error);
      const res = NextResponse.json({ customer });
      res.cookies.set(CUSTOMER_EMAIL_COOKIE, email, emailCookie());
      if (visitor.setGuestCookie) res.cookies.set("makeit_guest", visitor.guestToken, guestCookieOptions());
      return res;
    }

    const { data: customer } = await db
      .from("customers")
      .select("id, email, first_name, last_name, phone, password_hash")
      .eq("shop_id", shop.id)
      .eq("email", email)
      .maybeSingle();
    if (!customer) return publicShopError({ message: "No account with that email" });

    if (customer.password_hash) {
      if (!verifyPassword(password, customer.password_hash)) {
        return publicShopError({ message: "Wrong email or password" });
      }
    } else if (password) {
      // Upgrade legacy email-only accounts when they choose a password.
      await db
        .from("customers")
        .update({ password_hash: hashPassword(password), updated_at: new Date().toISOString() })
        .eq("id", customer.id);
    }

    const res = NextResponse.json({
      customer: {
        id: customer.id,
        email: customer.email,
        first_name: customer.first_name,
        last_name: customer.last_name,
        phone: customer.phone,
      },
    });
    res.cookies.set(CUSTOMER_EMAIL_COOKIE, email, emailCookie());
    return res;
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(CUSTOMER_EMAIL_COOKIE, "", { ...emailCookie(0), maxAge: 0 });
  return res;
}
