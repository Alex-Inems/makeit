import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { shopError, publicShopError } from "@/lib/shop/guard";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { customerAccountsEnabled, normalizeEmail } from "@/lib/shop/customer-auth";
import { CUSTOMER_EMAIL_COOKIE, guestCookieOptions, resolveStoreVisitor } from "@/lib/shop/guest";
import { ensureShopCustomer, toE164Phone } from "@/lib/auth/supabase-bridge";
import { supabaseAuthConfigured } from "@/lib/env";
import { copyResponseCookies, createRouteSupabase } from "@/lib/supabase/route";

function emailCookie(maxAge = 60 * 60 * 24 * 90) {
  return { path: "/", httpOnly: true, sameSite: "lax" as const, maxAge };
}

function plainText(value: string | null | undefined) {
  if (!value) return null;
  const text = value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  return text.length > 160 ? `${text.slice(0, 157).trim()}…` : text;
}

async function withOrderProducts(
  db: ReturnType<typeof supabaseAdmin>,
  orders: Array<{ id: string; name: string; total_price: number; financial_status: string }>,
) {
  if (!orders.length) return [];
  const { data: lineRows } = await db
    .from("order_line_items")
    .select("id, order_id, product_id, title, quantity, price")
    .in("order_id", orders.map((order) => order.id));
  const lines = lineRows ?? [];
  const productIds = [...new Set(lines.map((line) => line.product_id).filter(Boolean))] as string[];
  const descriptions = new Map<string, string | null>();
  const images = new Map<string, string>();
  if (productIds.length) {
    const [{ data: products }, { data: media }] = await Promise.all([
      db.from("products").select("id, body_html").in("id", productIds),
      db.from("product_media").select("product_id, src, position").in("product_id", productIds).order("position"),
    ]);
    for (const product of products ?? []) descriptions.set(product.id, plainText(product.body_html));
    for (const item of media ?? []) {
      if (item.src && !images.has(item.product_id)) images.set(item.product_id, item.src);
    }
  }
  const byOrder = new Map<string, Array<{ id: string; title: string; quantity: number; price: number; image: string | null; description: string | null }>>();
  for (const line of lines) {
    const group = byOrder.get(line.order_id) ?? [];
    group.push({
      id: line.id,
      title: line.title,
      quantity: line.quantity,
      price: line.price,
      image: line.product_id ? images.get(line.product_id) ?? null : null,
      description: line.product_id ? descriptions.get(line.product_id) ?? null : null,
    });
    byOrder.set(line.order_id, group);
  }
  return orders.map((order) => ({ ...order, lines: byOrder.get(order.id) ?? [] }));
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
          .select("id, email, first_name, last_name, phone, orders_count, total_spent")
          .eq("shop_id", shop.id)
          .eq("email", normalizeEmail(email))
          .maybeSingle();
        customer = data;
      }
    }

    if (!customer) {
      return Response.json({ customer: null, orders: [], accountsEnabled, checkoutRequiresLogin, authConfigured: supabaseAuthConfigured() });
    }

    const { data: orders } = await db
      .from("orders")
      .select("id, name, total_price, financial_status, fulfillment_status, created_at")
      .eq("shop_id", shop.id)
      .eq("customer_id", customer.id as string)
      .order("created_at", { ascending: false });

    return Response.json({
      customer,
      orders: await withOrderProducts(db, orders ?? []),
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

      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { first_name: firstName, last_name: lastName, shop_id: shop.id } },
        });
        if (error) return publicShopError({ message: error.message });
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
