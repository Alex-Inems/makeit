import { randomUUID } from "node:crypto";
import { after, NextResponse, type NextRequest } from "next/server";
import { ACCOUNT_COOKIE, ACCOUNT_HINT_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { isValidEmail, normalizeEmail } from "@/lib/auth/email";
import { hashPassword } from "@/lib/auth/password";
import { clearPendingSignup, notePendingSignup } from "@/lib/auth/pending-signup";
import { sessionClearVariants, shopCookie } from "@/lib/auth/session";
import { findAuthUserByEmail } from "@/lib/auth/auth-users";
import { findAccountByEmail, linkAccountShop } from "@/lib/auth/store";
import { createSupabaseAuthUser } from "@/lib/auth/supabase-bridge";
import { supabaseAuthConfigured } from "@/lib/env";
import { finishShopCritical, finishShopExtras, provisionShopFast } from "@/lib/shop/provision";
import { consented } from "@/lib/shop/policies";
import { handleize } from "@/lib/shop/handle";
import { incomingHost, shopSlug, storeHostname } from "@/lib/shop/url";
import { digitsOnly } from "@/lib/storefront/model";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { copyResponseCookies, createRouteSupabase } from "@/lib/supabase/route";

export const maxDuration = 30;

void import("@/lib/supabase/rest").then((m) => m.warmRest());

export async function POST(request: NextRequest) {
  const started = Date.now();
  const { WAITLIST_LAUNCH } = await import("@/lib/platform/waitlist-launch");
  if (WAITLIST_LAUNCH) {
    return NextResponse.json({ error: "Yangaa is in waitlist. Join at /waitlist." }, { status: 403 });
  }
  if (!supabaseAuthConfigured()) {
    return NextResponse.json(
      { error: "Supabase Auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY." },
      { status: 503 },
    );
  }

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
    tagline?: string;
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
  const phone = digitsOnly(body.phone || "");
  if (phone.length < 10 || phone.length > 15 || phone.startsWith("0")) {
    return NextResponse.json({ error: "Enter a valid WhatsApp number with country code" }, { status: 400 });
  }
  if (!consented(body.policies_consent)) {
    return NextResponse.json({ error: "Confirm the store policies to continue" }, { status: 400 });
  }

  const existing = (await findAccountByEmail(email)) || (await findAuthUserByEmail(email));
  if (existing) {
    return NextResponse.json({ error: "That email is already registered. Log in instead." }, { status: 409 });
  }

  const accountId = randomUUID();
  const shopId = randomUUID();
  const pendingHash = `pending:${accountId}`;
  const host = incomingHost(request.headers);
  const domain = storeHostname(handleize(name), undefined, host);

  const authJar = NextResponse.json({ ok: true });
  let authUserId: string;
  let shop: Awaited<ReturnType<typeof provisionShopFast>>;
  try {
    const user = await createSupabaseAuthUser({
      email,
      password,
      fullName: firstName || name,
      emailConfirm: true,
    });
    if (!user?.id) {
      return NextResponse.json({ error: "Could not create login. Try again." }, { status: 400 });
    }
    authUserId = user.id;

    const supabase = createRouteSupabase(request, authJar);
    notePendingSignup({
      accountId,
      email,
      firstName,
      passwordHash: pendingHash,
      shop: { id: shopId, name: name.trim(), shop_domain: domain, email },
    });
    const [signedIn, createdShop] = await Promise.all([
      supabase.auth.signInWithPassword({ email, password }),
      provisionShopFast({
        accountId,
        shopId,
        passwordHash: pendingHash,
        email,
        firstName,
        phone,
        emailVerifiedAt: null,
        name,
        city: body.city,
        currency: body.currency,
        country_code: body.country_code,
        industry: body.industry,
        sell_mode: body.sell_mode === "digital" ? "digital" : "store",
        host,
        policiesConsent: true,
        brand_color: body.brand_color,
        tagline: body.tagline,
      }),
    ]);
    if (signedIn.error || !signedIn.data.user) {
      clearPendingSignup(accountId);
      return NextResponse.json(
        { error: signedIn.error?.message || "Could not start your session. Try logging in." },
        { status: 400 },
      );
    }
    authUserId = signedIn.data.user.id;
    shop = createdShop;
  } catch (error) {
    clearPendingSignup(accountId);
    const message = error instanceof Error ? error.message : "Could not create login";
    if (/already|registered|exists/i.test(message)) {
      return NextResponse.json({ error: "That email is already registered. Log in instead." }, { status: 409 });
    }
    return NextResponse.json({ error: message }, { status: 400 });
  }

  await supabaseAdmin().from("accounts").update({ auth_user_id: authUserId }).eq("id", accountId);
  try {
    await linkAccountShop(accountId, shop.id);
    if (shop._critical) await finishShopCritical(shop._critical);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not finish shop setup";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  after(() => {
    void (async () => {
      try {
        try {
          const passwordHash = await hashPassword(password);
          await supabaseAdmin().from("accounts").update({ password_hash: passwordHash }).eq("id", accountId);
        } catch (error) {
          console.error("[signup] password hash", error);
        }
        await import("@/lib/auth/email-verification")
          .then(({ sendMerchantVerificationEmail }) => sendMerchantVerificationEmail(email))
          .catch((error) => console.error("[signup] verification email", error));
        await finishShopExtras(shop._extras);
      } catch (error) {
        console.error("[signup] deferred provision", error);
      } finally {
        clearPendingSignup(accountId);
      }
    })();
  });

  const ms = Date.now() - started;
  const response = NextResponse.json(
    {
      ok: true as const,
      account: { id: accountId, email, first_name: firstName },
      shop: { id: shop.id, name: shop.name, handle: shopSlug(shop), domain: shop.shop_domain },
      timing_ms: ms,
      auth: "supabase",
    },
    { status: 201 },
  );

  copyResponseCookies(authJar, response);
  // Drop any legacy merchant cookies from older clients.
  for (const clear of sessionClearVariants(host)) {
    response.cookies.set(ACCOUNT_COOKIE, "", clear);
    response.cookies.set(ACCOUNT_HINT_COOKIE, "", clear);
  }
  response.cookies.set(SHOP_COOKIE, shop.id, shopCookie(host));
  response.headers.set("Server-Timing", `signup;dur=${ms}`);
  return response;
}
