import { cookies } from "next/headers";
import { getAccount } from "@/lib/auth/account";
import { normalizeEmail } from "@/lib/auth/email";
import { SHOP_COOKIE } from "@/lib/auth/constants";
import { shopIdsForAccount } from "@/lib/auth/store";
import { CUSTOMER_EMAIL_COOKIE } from "@/lib/shop/guest";
import { supabaseAuthConfigured } from "@/lib/env";
import { peekStorefrontShop } from "@/lib/shop/shop";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { configuredAppDomain, hostnameOf, incomingHost, isLocalHostname } from "@/lib/shop/url";

function dashboardOrigin(request: Request) {
  const host = incomingHost(request.headers);
  if (isLocalHostname(host)) {
    const port = host.match(/:(\d+)$/)?.[1] || "";
    return `http://localhost${port ? `:${port}` : ""}`;
  }
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const domain = configuredAppDomain();
  if (domain) {
    const proto = request.headers.get("x-forwarded-proto") || "https";
    return `${proto}://${domain}`;
  }
  try {
    return new URL(request.url).origin;
  } catch {
    return hostnameOf(host) ? `https://${hostnameOf(host)}` : "http://localhost:3000";
  }
}

/**
 * Storefront-safe: is the current browser session the owner of this shop?
 * Merchant cookie, Supabase auth user, or customer email matching the owner account.
 */
export async function GET(request: Request) {
  try {
    const shop = await peekStorefrontShop(request);
    if (!shop) return Response.json({ owner: false });

    let accountId: string | null = null;
    const db = supabaseAdmin();

    const jar = await cookies();
    const selectedShop = jar.get(SHOP_COOKIE)?.value || "";

    const account = await getAccount();
    if (account) {
      const ids = await shopIdsForAccount(account.id);
      if (ids.includes(shop.id)) accountId = account.id;
      // Fresh signup: membership row may still be writing — match shop email + cookie.
      if (!accountId && normalizeEmail(account.email) === normalizeEmail(shop.email || "")) {
        accountId = account.id;
      }
      if (!accountId && selectedShop === shop.id) accountId = account.id;
    }

    if (!accountId && supabaseAuthConfigured()) {
      try {
        const { createServerSupabase } = await import("@/lib/supabase/server");
        const supabase = await createServerSupabase();
        const { data } = await supabase.auth.getUser();
        const authUserId = data.user?.id;
        const email = data.user?.email?.trim().toLowerCase();
        if (authUserId || email) {
          let ownerAccount: { id: string } | null = null;
          if (authUserId) {
            const { data: byAuth } = await db
              .from("accounts")
              .select("id")
              .eq("auth_user_id", authUserId)
              .maybeSingle();
            ownerAccount = byAuth;
          }
          if (!ownerAccount && email) {
            const { data: byEmail } = await db.from("accounts").select("id").eq("email", email).maybeSingle();
            ownerAccount = byEmail;
          }
          if (ownerAccount) {
            const ids = await shopIdsForAccount(ownerAccount.id);
            if (ids.includes(shop.id)) accountId = ownerAccount.id;
          }
        }
      } catch {
        // Not signed in via Supabase.
      }
    }

    if (!accountId) {
      const email = (await cookies()).get(CUSTOMER_EMAIL_COOKIE)?.value?.trim().toLowerCase();
      if (email) {
        const { data: byEmail } = await db.from("accounts").select("id").eq("email", email).maybeSingle();
        if (byEmail) {
          const ids = await shopIdsForAccount(byEmail.id);
          if (ids.includes(shop.id)) accountId = byEmail.id;
        }
      }
    }

    if (!accountId) return Response.json({ owner: false });

    const origin = dashboardOrigin(request);
    return Response.json({
      owner: true,
      dashboard_url: `${origin}/dashboard?shop=${encodeURIComponent(shop.id)}`,
      shop_id: shop.id,
    });
  } catch {
    return Response.json({ owner: false });
  }
}
