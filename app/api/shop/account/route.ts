import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError, publicShopError } from "@/lib/shop/guard";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { customerAccountsEnabled, normalizeEmail } from "@/lib/shop/customer-auth";
import { CUSTOMER_EMAIL_COOKIE, guestCookieOptions, resolveStoreVisitor } from "@/lib/shop/guest";
import { findAuthUserByEmail } from "@/lib/auth/auth-users";
import { ensureShopCustomer, toE164Phone } from "@/lib/auth/supabase-bridge";
import { supabaseAuthConfigured } from "@/lib/env";
import { copyResponseCookies, createRouteSupabase } from "@/lib/supabase/route";
import { withOrderProducts, type CustomerOrderRow } from "@/lib/shop/account-orders";

function emailCookie(maxAge = 60 * 60 * 24 * 90) {
  return { path: "/", httpOnly: true, sameSite: "lax" as const, maxAge };
}

function withCustomer(response: NextResponse, email: string) {
  response.cookies.set(CUSTOMER_EMAIL_COOKIE, normalizeEmail(email), emailCookie());
  return response;
}

export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const db = supabaseAdmin();
    const { data: settings } = await db
      .from("shop_settings")
      .select("customer_accounts, checkout")
      .eq("shop_id", shop.id)
      .maybeSingle();
    const accountsEnabled = customerAccountsEnabled(settings);
    const checkoutRequiresLogin = true;

    let customer = null as null | Record<string, unknown>;
    if (supabaseAuthConfigured()) {
      try {
        const { createServerSupabase } = await import("@/lib/supabase/server");
        const supabase = await createServerSupabase();
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          customer = await ensureShopCustomer({
            shopId: shop.id,
            authUserId: data.user.id,
            email: data.user.email,
            phone: data.user.phone,
            firstName: (data.user.user_metadata?.first_name as string) || null,
            lastName: (data.user.user_metadata?.last_name as string) || null,
          });
        }
      } catch {
        // Fall back to email cookie.
      }
    }

    if (!customer) {
      const email = (await cookies()).get(CUSTOMER_EMAIL_COOKIE)?.value;
      if (email) {
        const { data } = await db
          .from("customers")
          .select("id, email, first_name, last_name, phone, orders_count, total_spent, accepts_marketing")
          .eq("shop_id", shop.id)
          .eq("email", normalizeEmail(email))
          .maybeSingle();
        customer = data;
      }
    }

    if (!customer) {
      return Response.json({ customer: null, orders: [], accountsEnabled, checkoutRequiresLogin, authConfigured: supabaseAuthConfigured() });
    }

    if (customer.id) {
      const { data: prefs } = await db
        .from("customers")
        .select("accepts_marketing, phone, email")
        .eq("id", customer.id as string)
        .maybeSingle();
      if (prefs) customer = { ...customer, ...prefs };
    }

    const { data: orders } = await db
      .from("orders")
      .select("id, name, total_price, financial_status, fulfillment_status, created_at")
      .eq("shop_id", shop.id)
      .eq("customer_id", customer.id as string)
      .order("created_at", { ascending: false });

    const { data: tagRow } = await db.from("customers").select("tags").eq("id", customer.id as string).maybeSingle();
    const hidden = new Set(
      (Array.isArray(tagRow?.tags) ? tagRow.tags.map(String) : [])
        .filter((tag) => tag.startsWith("hidden-order:"))
        .map((tag) => tag.slice("hidden-order:".length)),
    );
    const visible = ((orders ?? []) as CustomerOrderRow[]).filter((order) => !hidden.has(order.id));

    return Response.json({
      customer,
      orders: await withOrderProducts(db, visible),
      accountsEnabled,
      checkoutRequiresLogin,
      authConfigured: supabaseAuthConfigured(),
    });
  } catch (error) {
    return shopError(error as { message?: string });
  }
}

export async function POST(request: NextRequest) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const db = supabaseAdmin();
    const { data: settings } = await db.from("shop_settings").select("customer_accounts").eq("shop_id", shop.id).maybeSingle();
    if (!customerAccountsEnabled(settings)) {
      return publicShopError({ message: "This store is not accepting customer accounts right now" });
    }

    const body = await request.json();
    const mode = String(body.mode || body.action || "password").toLowerCase();
    const email = normalizeEmail(String(body.email || ""));
    const password = String(body.password || "");
    const phone = body.phone ? toE164Phone(String(body.phone)) : "";
    const token = String(body.token || "").trim();
    const firstName = String(body.first_name || "").trim();
    const lastName = String(body.last_name || "").trim();

    if (!supabaseAuthConfigured()) {
      return publicShopError({ message: "Sign-in is not configured yet. Ask the store to enable Supabase Auth." });
    }

    if (mode === "email_otp") {
      if (!email) return publicShopError({ message: "Enter a valid email" });
      const response = NextResponse.json({ ok: true, sent: true, channel: "email" });
      const supabase = createRouteSupabase(request, response);
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true, data: { first_name: firstName, last_name: lastName, shop_id: shop.id } },
      });
      if (error) return publicShopError({ message: error.message });
      return response;
    }

    if (mode === "phone_otp") {
      if (!phone) return publicShopError({ message: "Enter a valid phone number" });
      const response = NextResponse.json({ ok: true, sent: true, channel: "phone" });
      const supabase = createRouteSupabase(request, response);
      const { error } = await supabase.auth.signInWithOtp({
        phone,
        options: { shouldCreateUser: true, data: { first_name: firstName, last_name: lastName, shop_id: shop.id } },
      });
      if (error) return publicShopError({ message: error.message });
      return response;
    }

    if (mode === "verify_email_otp" || mode === "verify_phone_otp") {
      const response = NextResponse.json({ ok: true, customer: null as null | object });
      const supabase = createRouteSupabase(request, response);
      const verified =
        mode === "verify_email_otp"
          ? await supabase.auth.verifyOtp({ email, token, type: "email" })
          : await supabase.auth.verifyOtp({ phone, token, type: "sms" });
      if (verified.error || !verified.data.user) {
        return publicShopError({ message: verified.error?.message || "Invalid code" });
      }
      const user = verified.data.user;
      const customer = await ensureShopCustomer({
        shopId: shop.id,
        authUserId: user.id,
        email: user.email || email || null,
        phone: user.phone || phone || null,
        firstName: firstName || (user.user_metadata?.first_name as string) || null,
        lastName: lastName || (user.user_metadata?.last_name as string) || null,
      });
      if (!customer) return publicShopError({ message: "Could not create customer account" });
      const visitor = await resolveStoreVisitor(shop.id);
      const finalResponse = withCustomer(
        NextResponse.json({ ok: true, customer }),
        String(customer.email || email || `${customer.id}@customers.local`),
      );
      copyResponseCookies(response, finalResponse);
      if (visitor.setGuestCookie) finalResponse.cookies.set("makeit_guest", visitor.guestToken, guestCookieOptions());
      return finalResponse;
    }

    if (mode === "register" || mode === "password" || mode === "login") {
      if (!email || !email.includes("@")) return publicShopError({ message: "Enter a valid email" });
      if (password.length < 6) return publicShopError({ message: "Password must be at least 6 characters" });

      const response = NextResponse.json({ ok: true, customer: null as null | object });
      const supabase = createRouteSupabase(request, response);
      const { data: existingCustomer } = await db
        .from("customers")
        .select("id, auth_user_id")
        .eq("shop_id", shop.id)
        .eq("email", email)
        .maybeSingle();
      const existingAuth = await findAuthUserByEmail(email);

      if (mode === "register") {
        if (existingCustomer || existingAuth) {
          return publicShopError({ message: "That email is already registered. Log in instead." });
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { first_name: firstName, last_name: lastName, shop_id: shop.id } },
        });
        if (error) {
          const message = error.message.toLowerCase();
          if (message.includes("already") || message.includes("registered")) {
            return publicShopError({ message: "That email is already registered. Log in instead." });
          }
          return publicShopError({ message: error.message });
        }
        if (!data.user) return publicShopError({ message: "Could not create account" });
        const customer = await ensureShopCustomer({
          shopId: shop.id,
          authUserId: data.user.id,
          email,
          phone: phone || null,
          firstName,
          lastName,
        });
        if (!customer) return publicShopError({ message: "Could not create customer account" });
        const finalResponse = withCustomer(NextResponse.json({ ok: true, customer }), email);
        copyResponseCookies(response, finalResponse);
        return finalResponse;
      }

      if (!existingCustomer && !existingAuth) {
        return publicShopError({ message: "No account found. Register instead." });
      }
      const signedIn = await supabase.auth.signInWithPassword({ email, password });
      if (signedIn.error || !signedIn.data.user) {
        return publicShopError({ message: signedIn.error?.message || "Wrong email or password" });
      }
      const customer = await ensureShopCustomer({
        shopId: shop.id,
        authUserId: signedIn.data.user.id,
        email: signedIn.data.user.email || email,
        phone: signedIn.data.user.phone || phone || null,
        firstName: firstName || (signedIn.data.user.user_metadata?.first_name as string) || null,
        lastName: lastName || (signedIn.data.user.user_metadata?.last_name as string) || null,
      });
      if (!customer) return publicShopError({ message: "Could not load customer account" });
      const finalResponse = withCustomer(NextResponse.json({ ok: true, customer }), String(customer.email || email));
      copyResponseCookies(response, finalResponse);
      return finalResponse;
    }

    return publicShopError({ message: "Unsupported sign-in method" });
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ error: "Store not found" }, { status: 404 });
    const email = (await cookies()).get(CUSTOMER_EMAIL_COOKIE)?.value;
    if (!email) return Response.json({ error: "Sign in first." }, { status: 401 });
    const body = (await request.json().catch(() => ({}))) as { accepts_marketing?: boolean; erase?: boolean; hide_order?: string };
    const db = supabaseAdmin();
    const { data: customer } = await db
      .from("customers")
      .select("id, tags")
      .eq("shop_id", shop.id)
      .eq("email", normalizeEmail(email))
      .maybeSingle();
    if (!customer) return Response.json({ error: "Account not found." }, { status: 404 });
    const tags = Array.isArray(customer.tags) ? customer.tags.map(String) : [];
    const hideOrder = String(body.hide_order || "").trim();
    if (hideOrder) {
      const { data: order } = await db
        .from("orders")
        .select("id")
        .eq("id", hideOrder)
        .eq("shop_id", shop.id)
        .eq("customer_id", customer.id)
        .maybeSingle();
      if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
      const tag = `hidden-order:${hideOrder}`;
      if (!tags.includes(tag)) {
        const { error } = await db.from("customers").update({ tags: [...tags, tag] }).eq("id", customer.id);
        if (error) return publicShopError(error);
      }
      return Response.json({ ok: true });
    }
    const next: Record<string, unknown> = {
      accepts_marketing: body.erase ? false : Boolean(body.accepts_marketing),
      accepts_marketing_updated_at: new Date().toISOString(),
    };
    if (body.erase && !tags.includes("erasure-requested")) {
      next.tags = [...tags, "erasure-requested"];
    }
    const { error } = await db.from("customers").update(next).eq("id", customer.id);
    if (error) return publicShopError(error);
    return Response.json({ ok: true, accepts_marketing: next.accepts_marketing === true, erasure_requested: Boolean(body.erase) });
  } catch (error) {
    return publicShopError(error as { message?: string });
  }
}

export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(CUSTOMER_EMAIL_COOKIE, "", { ...emailCookie(0), maxAge: 0 });
  if (supabaseAuthConfigured()) {
    try {
      const supabase = createRouteSupabase(request, response);
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
  }
  return response;
}
