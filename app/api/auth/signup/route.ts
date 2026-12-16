import { randomUUID } from "node:crypto";
import { after, NextResponse } from "next/server";
import { isValidEmail, normalizeEmail } from "@/lib/auth/email";
import { hashPassword } from "@/lib/auth/password";
import { ACCOUNT_COOKIE, SHOP_COOKIE } from "@/lib/auth/constants";
import { clearPendingSignup, notePendingSignup } from "@/lib/auth/pending-signup";
import { accountCookie, shopCookie, signAccountId } from "@/lib/auth/session";
import { findAccountByEmail } from "@/lib/auth/store";
import { createSupabaseAuthUser } from "@/lib/auth/supabase-bridge";
import { supabaseAuthConfigured } from "@/lib/env";
import { finishShopCritical, finishShopExtras, provisionShopFast } from "@/lib/shop/provision";
import { consented } from "@/lib/shop/policies";
import { handleize } from "@/lib/shop/handle";
import { incomingHost, shopSlug, storeHostname } from "@/lib/shop/url";
import { digitsOnly } from "@/lib/storefront/model";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const maxDuration = 30;

void import("@/lib/supabase/rest").then((m) => m.warmRest());

export async function POST(request: Request) {
  const started = Date.now();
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
  // Expect international digits (country code + national), 10–15 total.
  if (phone.length < 10 || phone.length > 15 || phone.startsWith("0")) {
    return NextResponse.json({ error: "Enter a valid WhatsApp number with country code" }, { status: 400 });
  }
  if (!consented(body.policies_consent)) {
    return NextResponse.json({ error: "Confirm the store policies to continue" }, { status: 400 });
  }

  const existing = await findAccountByEmail(email);
  if (existing) {
    return NextResponse.json({ error: "That email is already registered. Log in instead." }, { status: 409 });
  }

  const accountId = randomUUID();
  const shopId = randomUUID();
  const pendingHash = `pending:${accountId}`;
  const domain = storeHostname(handleize(name), undefined, incomingHost(request.headers));

  notePendingSignup({
    accountId,
    email,
    firstName,
    passwordHash: pendingHash,
    shop: { id: shopId, name: name.trim(), shop_domain: domain, email },
  });

  const work = provisionShopFast({
    accountId,
    shopId,
    passwordHash: pendingHash,
    email,
    firstName,
    phone,
    emailVerifiedAt: supabaseAuthConfigured() ? null : new Date().toISOString(),
    name,
    city: body.city,
    currency: body.currency,
    country_code: body.country_code,
    industry: body.industry,
    sell_mode: body.sell_mode === "digital" ? "digital" : "store",
    host: incomingHost(request.headers),
    policiesConsent: true,
    brand_color: body.brand_color,
    tagline: body.tagline,
  });

  after(() => {
    void (async () => {
      try {
        const shop = await work;
        try {
          const passwordHash = await hashPassword(password);
          await supabaseAdmin().from("accounts").update({ password_hash: passwordHash }).eq("id", accountId);
        } catch (error) {
          console.error("[signup] password hash", error);
        }
        if (shop._critical) await finishShopCritical(shop._critical);
        if (supabaseAuthConfigured()) {
          try {
            const user = await createSupabaseAuthUser({
              email,
              password,
              phone,
              fullName: firstName || name,
              emailConfirm: false,
            });
            if (user?.id) {
              await supabaseAdmin().from("accounts").update({ auth_user_id: user.id }).eq("id", accountId);
            }
            await import("@/lib/auth/email-verification")
              .then(({ sendMerchantVerificationEmail }) => sendMerchantVerificationEmail(email))
              .catch((error) => console.error("[signup] verification email", error));
          } catch (error) {
            console.error("[signup] deferred auth user", error);
          }
        }
        await finishShopExtras(shop._extras);
      } catch (error) {
        console.error("[signup] deferred provision", error);
      } finally {
        clearPendingSignup(accountId);
      }
    })();
  });

  // Cap wait so signup never blocks past ~0.5s; pending bridge covers the rest.
  const BUDGET_MS = Math.max(50, 480 - (Date.now() - started));
  const shop = await Promise.race([
    work,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), BUDGET_MS)),
  ]);

  const ms = Date.now() - started;
  const payload =
    shop === null
      ? {
          ok: true as const,
          account: { id: accountId, email, first_name: firstName },
          shop: { id: shopId, name: name.trim(), handle: handleize(name), domain },
          timing_ms: ms,
          deferred: true,
        }
      : {
          ok: true as const,
          account: { id: accountId, email, first_name: firstName },
          shop: { id: shop.id, name: shop.name, handle: shopSlug(shop), domain: shop.shop_domain },
          timing_ms: ms,
        };

  const response = NextResponse.json(payload, { status: 201 });
  response.cookies.set(ACCOUNT_COOKIE, signAccountId(accountId), accountCookie());
  response.cookies.set(SHOP_COOKIE, shop === null ? shopId : shop.id, shopCookie());
  response.headers.set("Server-Timing", `signup;dur=${ms}`);
  return response;
}
