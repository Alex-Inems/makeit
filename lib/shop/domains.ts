import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  addVercelProjectDomain,
  getVercelDnsHints,
  removeVercelProjectDomain,
  vercelDefaultDns,
  vercelDomainsConfigured,
  verifyVercelProjectDomain,
} from "@/lib/hosting/vercel-domains";
import { isCustomPrimary, isValidCustomHost, normalizeCustomHost } from "@/lib/shop/domain-host";
import { hostnameOf, shopSlug, storefrontOrigin } from "@/lib/shop/url";
import type { Shop } from "@/lib/shop/shop";

export { isValidCustomHost, normalizeCustomHost } from "@/lib/shop/domain-host";

export function platformTargetHost() {
  return vercelDefaultDns("shop.example.com").target;
}

export async function dnsInstructions(host: string) {
  const hints = await getVercelDnsHints(host);
  return {
    host,
    target: hints.target,
    apex: hints.apex,
    records: hints.records,
    auto_connect: vercelDomainsConfigured(),
  };
}

export async function listShopDomains(shopId: string) {
  const { data, error } = await supabaseAdmin()
    .from("domains")
    .select("id, host, kind, ssl_enabled")
    .eq("shop_id", shopId)
    .order("kind", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addCustomDomain(shop: Shop, rawHost: string, makePrimary = true) {
  const host = normalizeCustomHost(rawHost);
  if (!isValidCustomHost(host)) {
    throw new Error("Enter a valid domain like shop.yourbrand.com (not your MAKEIT subdomain).");
  }
  const db = supabaseAdmin();
  const { data: taken } = await db.from("domains").select("id, shop_id").eq("host", host).maybeSingle();
  if (taken && taken.shop_id !== shop.id) {
    throw new Error("That domain is already connected to another shop.");
  }

  // Register on Vercel first so SSL can issue once DNS is pointed.
  const hosting = await addVercelProjectDomain(host);

  if (taken && taken.shop_id === shop.id) {
    if (makePrimary) await setPrimaryDomain(shop, host);
    return {
      host,
      existing: true,
      hosting: {
        configured: vercelDomainsConfigured(),
        skipped: Boolean(hosting.skipped),
        verified: hosting.verified,
        verification: hosting.verification || [],
      },
    };
  }

  const { error } = await db.from("domains").insert({
    shop_id: shop.id,
    host,
    kind: makePrimary ? "primary" : "alias",
    ssl_enabled: true,
  });
  if (error) {
    try {
      await removeVercelProjectDomain(host);
    } catch {
      /* ignore */
    }
    throw new Error(error.message);
  }

  if (makePrimary) await setPrimaryDomain(shop, host);
  return {
    host,
    existing: false,
    hosting: {
      configured: vercelDomainsConfigured(),
      skipped: Boolean(hosting.skipped),
      verified: hosting.verified,
      verification: hosting.verification || [],
    },
  };
}

export async function setPrimaryDomain(shop: Shop, rawHost: string) {
  const host = normalizeCustomHost(rawHost);
  const db = supabaseAdmin();
  const { data: row } = await db.from("domains").select("id").eq("shop_id", shop.id).eq("host", host).maybeSingle();
  if (!row) throw new Error("Add the domain first.");

  await db.from("domains").update({ kind: "alias" }).eq("shop_id", shop.id).neq("host", host);
  await db.from("domains").update({ kind: "primary" }).eq("id", row.id);
  await db.from("shops").update({ primary_domain: host, updated_at: new Date().toISOString() }).eq("id", shop.id);
  return host;
}

export async function removeCustomDomain(shop: Shop, rawHost: string) {
  const host = normalizeCustomHost(rawHost);
  if (host === hostnameOf(shop.shop_domain)) {
    throw new Error("You can’t remove your MAKEIT shop link.");
  }
  const db = supabaseAdmin();
  const { error } = await db.from("domains").delete().eq("shop_id", shop.id).eq("host", host);
  if (error) throw new Error(error.message);
  if (hostnameOf(shop.primary_domain) === host) {
    await db
      .from("shops")
      .update({ primary_domain: shop.shop_domain, updated_at: new Date().toISOString() })
      .eq("id", shop.id);
    await db.from("domains").update({ kind: "primary" }).eq("shop_id", shop.id).eq("host", shop.shop_domain);
  }
  try {
    await removeVercelProjectDomain(host);
  } catch {
    // Domain already removed from shop; hosting cleanup can be retried later.
  }
}

export async function refreshCustomDomain(hostRaw: string) {
  const host = normalizeCustomHost(hostRaw);
  if (!isValidCustomHost(host)) throw new Error("Invalid domain.");
  const verified = (await verifyVercelProjectDomain(host)) || { name: host, verified: false };
  const dns = await dnsInstructions(host);
  return { host, verified: verified.verified, verification: verified.verification || [], dns };
}

/** Prefer custom primary domain for shared shop links. */
export function preferredStorefrontUrl(shop: Shop, hostHint?: string | null) {
  if (isCustomPrimary(shop)) {
    return `https://${hostnameOf(shop.primary_domain)}`;
  }
  const slug = shopSlug(shop);
  if (!slug) return "";
  return storefrontOrigin(slug, hostHint);
}
