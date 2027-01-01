import { cookies, headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAccount } from "@/lib/auth/account";
import { shopIdsForAccount } from "@/lib/auth/store";
import { SHOP_COOKIE } from "@/lib/auth/constants";
import { normalizeShopRow, normalizeShopRows, shopDomainColumn } from "./domain-column";
import { hostsForSlug, shopSlugFromHost } from "./url";

export type Shop = {
  id: string;
  name: string;
  shop_domain: string;
  primary_domain: string | null;
  email: string;
  customer_email: string | null;
  phone: string | null;
  currency: string;
  money_format: string;
  timezone: string;
  unit_system: string;
  weight_unit: string;
  country_code: string;
  province_code: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  zip: string | null;
  plan: string;
  taxes_included: boolean;
  tax_shipping: boolean;
  password_enabled: boolean;
  brand_color: string | null;
  logo_url: string | null;
  enabled_presentment_currencies: string[];
  bachs_account_id?: string | null;
  bachs_payout_destination_status?: string | null;
  bachs_payout_schedule_set?: boolean | null;
};

export type ShopListRow = Pick<Shop, "id" | "name" | "shop_domain" | "plan" | "city" | "currency" | "email"> & { created_at: string };

export function publicShop(shop: Shop) {
  return {
    id: shop.id,
    name: shop.name,
    shop_domain: shop.shop_domain,
    primary_domain: shop.primary_domain,
    currency: shop.currency,
    money_format: shop.money_format,
    brand_color: shop.brand_color,
    logo_url: shop.logo_url,
    country_code: shop.country_code,
    city: shop.city,
    email: shop.customer_email || shop.email,
    phone: shop.phone,
  };
}

export async function listShopsForAccount(accountId: string) {
  const db = supabaseAdmin();
  const ids = await shopIdsForAccount(accountId);
  if (!ids.length) return [] as ShopListRow[];
  const domainCol = await shopDomainColumn();
  const select =
    domainCol === "myshopify_domain"
      ? "id, name, myshopify_domain, plan, city, currency, email, created_at"
      : "id, name, shop_domain, plan, city, currency, email, created_at";
  const { data, error } = await db.from("shops").select(select).in("id", ids).order("created_at");
  if (error) throw new Error(error.message);
  return normalizeShopRows((data ?? []) as Array<Record<string, unknown>>) as ShopListRow[];
}

export async function listShops() {
  const account = await getAccount();
  if (!account) return [] as ShopListRow[];
  return listShopsForAccount(account.id);
}

export async function findShopBySlug(slug: string, host?: string | null) {
  const handle = slug.trim().toLowerCase();
  if (!handle || handle.includes("/") || handle.includes(".")) return null;
  const db = supabaseAdmin();
  const hosts = hostsForSlug(handle, host);
  const domainCol = await shopDomainColumn();
  const query = db.from("shops").select("*");
  const { data, error } =
    domainCol === "myshopify_domain"
      ? await query.in("myshopify_domain", hosts).maybeSingle()
      : await query.in("shop_domain", hosts).maybeSingle();
  if (error) {
    if (isMissingRelation(error)) return null;
    throw new Error(error.message);
  }
  if (data) return normalizeShopRow(data) as Shop;
  const { data: byPrimary } = await db.from("shops").select("*").in("primary_domain", hosts).maybeSingle();
  if (byPrimary) return normalizeShopRow(byPrimary) as Shop;
  const { data: domain, error: domainError } = await db.from("domains").select("shop_id").in("host", hosts).maybeSingle();
  if (domainError && !isMissingRelation(domainError)) throw new Error(domainError.message);
  if (!domain?.shop_id) return null;
  const { data: shop } = await db.from("shops").select("*").eq("id", domain.shop_id).maybeSingle();
  return (normalizeShopRow(shop) as Shop | null) ?? null;
}

export async function findShopByHost(host: string) {
  const hostname = host.split(":")[0].toLowerCase();
  if (!/^[a-z0-9.-]+$/.test(hostname)) return null;
  const db = supabaseAdmin();
  const { data: domain, error } = await db.from("domains").select("shop_id").eq("host", hostname).maybeSingle();
  if (error && !isMissingRelation(error)) throw new Error(error.message);
  if (domain?.shop_id) {
    const { data } = await db.from("shops").select("*").eq("id", domain.shop_id).maybeSingle();
    if (data) return normalizeShopRow(data) as Shop;
  }
  const domainCol = await shopDomainColumn();
  const domainFilter =
    domainCol === "myshopify_domain"
      ? `myshopify_domain.eq.${hostname},primary_domain.eq.${hostname}`
      : `shop_domain.eq.${hostname},primary_domain.eq.${hostname}`;
  const { data } = await db.from("shops").select("*").or(domainFilter).maybeSingle();
  if (data) return normalizeShopRow(data) as Shop;
  const slug = shopSlugFromHost(hostname);
  if (slug) return findShopBySlug(slug, hostname);
  return null;
}

function storeHintFrom(h: Headers, url?: string) {
  const requestHost = h.get("x-forwarded-host") || h.get("host") || "";
  const fromHeader = h.get("x-makeit-store")?.trim().toLowerCase();
  if (fromHeader) return { slug: fromHeader, host: requestHost };
  const fromNext = h.get("next-url");
  const candidates = [url, fromNext, h.get("x-url"), h.get("referer")];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const parsed = candidate.startsWith("http") ? new URL(candidate) : new URL(candidate, "http://makeit.local");
      const store = parsed.searchParams.get("store")?.trim().toLowerCase();
      if (store) return { slug: store, host: requestHost };
      const fromPath = parsed.pathname.match(/^\/s\/([^/]+)/)?.[1];
      if (fromPath) return { slug: fromPath, host: requestHost };
    } catch {
      continue;
    }
  }
  const slug = shopSlugFromHost(requestHost);
  return { slug, host: requestHost };
}

export async function peekStorefrontShop(request?: Request) {
  const h = request?.headers ?? (await headers());
  const hint = storeHintFrom(h, request?.url);
  if (hint.slug) return findShopBySlug(hint.slug, hint.host);
  if (hint.host) return findShopByHost(hint.host);
  return null;
}

export async function getStorefrontShop(request?: Request): Promise<Shop> {
  const shop = await peekStorefrontShop(request);
  if (!shop) throw new Error("Store not found");
  return shop;
}

const shopRowCache = new Map<string, { at: number; shop: Shop }>();
const SHOP_ROW_MS = 45_000;

export function forgetShop(shopId: string) {
  for (const key of shopRowCache.keys()) {
    if (key.endsWith(`:${shopId}`)) shopRowCache.delete(key);
  }
}

export async function getShop(): Promise<Shop> {
  const db = supabaseAdmin();
  const jar = await cookies();
  const selected = jar.get(SHOP_COOKIE)?.value;
  const account = await getAccount();
  if (account && selected) {
    const cached = shopRowCache.get(`${account.id}:${selected}`);
    if (cached && Date.now() - cached.at < SHOP_ROW_MS) return cached.shop;
  }
  if (account) {
    // Fast path: shop cookie → one shops row (skip account_shops listing).
    if (selected) {
      const { data, error } = await db.from("shops").select("*").eq("id", selected).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        const emailMatch = String(data.email || "").toLowerCase() === account.email.toLowerCase();
        if (emailMatch) {
          const { linkAccountShop } = await import("@/lib/auth/store");
          await linkAccountShop(account.id, data.id).catch(() => undefined);
          const shop = normalizeShopRow(data) as Shop;
          shopRowCache.set(`${account.id}:${selected}`, { at: Date.now(), shop });
          return shop;
        }
        const ids = await shopIdsForAccount(account.id);
        if (ids.includes(selected)) return normalizeShopRow(data) as Shop;
      }
    }
    const shops = await listShopsForAccount(account.id);
    const allowed = selected ? shops.find((shop) => shop.id === selected) : shops[0];
    const id = allowed?.id ?? shops[0]?.id;
    if (id) {
      const { data, error } = await db.from("shops").select("*").eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) return normalizeShopRow(data) as Shop;
    }
    const { pendingShopForAccount } = await import("@/lib/auth/pending-signup");
    const pending = pendingShopForAccount(account.id, selected);
    if (pending) {
      return {
        id: pending.id,
        name: pending.name,
        shop_domain: pending.shop_domain,
        primary_domain: pending.shop_domain,
        email: pending.email,
        customer_email: pending.email,
        phone: null,
        currency: "NGN",
        money_format: "₦{{amount}}",
        timezone: "Africa/Lagos",
        unit_system: "metric",
        weight_unit: "kg",
        country_code: "NG",
        province_code: null,
        address1: null,
        address2: null,
        city: null,
        zip: null,
        plan: "trial",
        taxes_included: false,
        tax_shipping: false,
        password_enabled: false,
        brand_color: null,
        logo_url: null,
        enabled_presentment_currencies: ["NGN"],
      } as Shop;
    }
    throw new Error("No shop yet — create a store from /stores/new.");
  }
  if (selected) {
    const { data, error } = await db.from("shops").select("*").eq("id", selected).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return normalizeShopRow(data) as Shop;
  }
  throw new Error("No shop yet — create a store from /stores/new.");
}

export function isMissingRelation(error: { message?: string } | null) {
  const message = error?.message?.toLowerCase() ?? "";
  return message.includes("does not exist") || message.includes("schema cache");
}
