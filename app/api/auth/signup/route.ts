import { NextResponse } from "next/server";
import { isValidEmail, normalizeEmail } from "@/lib/auth/account";
import { hashPassword } from "@/lib/auth/password";
import { ACCOUNT_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { accountCookie, shopCookie, signAccountId } from "@/lib/auth/session";
import { createAccount, findAccountByEmail } from "@/lib/auth/store";
import { createSupabaseAuthUser } from "@/lib/auth/supabase-bridge";
import { supabaseAuthConfigured } from "@/lib/env";
import { provisionShop } from "@/lib/shop/provision";
import { consented } from "@/lib/shop/policies";
import { incomingHost, shopSlug } from "@/lib/shop/url";
import { validPhone } from "@/lib/storefront/model";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 30;

export async function POST(request: Request) {
  const body = (await request.json()) as {
    email?: string;
    password?: string;
    first_name?: string;
    name?: string;
    city?: string;
    currency?: string;
    country_code?: string;
    industry?: string;
    sell_mode?: string;
    phone?: string;
    policies_consent?: boolean | string;
    brand_color?: string;
  };
  const email = normalizeEmail(body.email || "");
  const password = String(body.password || "");
  const firstName = String(body.first_name || "").trim() || null;
  const name = String(body.name || "").trim();
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Enter a full email, like you@email.com." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }
  if (!name) {
    return NextResponse.json({ error: "Store name is required" }, { status: 400 });
  }
  const phone = String(body.phone || "").trim();
  if (!validPhone(phone)) {
    return NextResponse.json({ error: "Enter a valid WhatsApp number" }, { status: 400 });
  }
  if (!consented(body.policies_consent)) {
    return NextResponse.json({ error: "Confirm the store policies to continue" }, { status: 400 });
  }
  try {
    if (await findAccountByEmail(email)) {
      return NextResponse.json({ error: "That email is already registered. Log in instead." }, { status: 409 });
    }
    let authUserId: string | null = null;
    if (supabaseAuthConfigured()) {
      try {
        const user = await createSupabaseAuthUser({
          email,
          password,
          phone,
          fullName: firstName || name,
          emailConfirm: false,
        });
        authUserId = user?.id || null;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not create auth user";
        if (/already|registered/i.test(message)) {
          return NextResponse.json({ error: "That email is already registered. Log in instead." }, { status: 409 });
        }
        return NextResponse.json({ error: message }, { status: 400 });
      }
    }
    const account = await createAccount({ email, password_hash: await hashPassword(password), first_name: firstName });
    // With Supabase Auth: verify before selling. Without it: treat as verified so products can go live.
    const linkPatch: Record<string, unknown> = { phone };
    if (authUserId) linkPatch.auth_user_id = authUserId;
    linkPatch.email_verified_at = supabaseAuthConfigured() ? null : new Date().toISOString();
    const { error: linkError } = await supabaseAdmin().from("accounts").update(linkPatch).eq("id", account.id);
    if (linkError && /email_verified_at|schema cache|does not exist/i.test(linkError.message)) {
      await supabaseAdmin()
        .from("accounts")
        .update({ auth_user_id: authUserId, phone })
        .eq("id", account.id);
    }
    if (supabaseAuthConfigured()) {
      try {
        const { sendMerchantVerificationEmail } = await import("@/lib/auth/email-verification");
        await sendMerchantVerificationEmail(email);
      } catch (error) {
        console.error("[signup] verification email", error);
      }
    }
    const shop = await provisionShop({
      name,
      email,
      city: body.city,
      currency: body.currency,
      country_code: body.country_code,
      industry: body.industry,
      sell_mode: body.sell_mode === "digital" ? "digital" : "store",
      accountId: account.id,
      firstName,
      host: incomingHost(request.headers),
      phone,
      policiesConsent: true,
      brand_color: body.brand_color,
    });
    const response = NextResponse.json(
      {
        ok: true,
        account: { id: account.id, email: account.email, first_name: account.first_name },
        shop: { id: shop.id, name: shop.name, handle: shopSlug(shop), domain: shop.shop_domain },
      },
      { status: 201 },
    );
    response.cookies.set(ACCOUNT_COOKIE, signAccountId(account.id), accountCookie());
    response.cookies.set(SHOP_COOKIE, shop.id, shopCookie());
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create account";
    const status = message.includes("already exists") ? 409 : 400;
    return NextResponse.json({ error: message.includes("already exists") ? "That email is already registered. Log in instead." : message }, { status });
  }
}
