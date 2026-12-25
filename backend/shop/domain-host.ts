import { configuredAppDomain, hostnameOf } from "@/lib/shop/url";

export function normalizeCustomHost(raw: string) {
  let host = hostnameOf(raw.trim().toLowerCase());
  if (host.startsWith("www.")) host = host.slice(4);
  return host;
}

export function isValidCustomHost(host: string) {
  if (!host || host.length > 253) return false;
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return false;
  if (host.includes("..")) return false;
  const apex = configuredAppDomain();
  if (apex && (host === apex || host.endsWith(`.${apex}`))) return false;
  if (host === "localhost" || host.endsWith(".lvh.me") || host.endsWith(".localhost")) return false;
  return true;
}

export function isCustomPrimary(
  shop: { shop_domain?: string | null; primary_domain?: string | null },
) {
  const primary = hostnameOf(shop.primary_domain);
  const platform = hostnameOf(shop.shop_domain);
  return Boolean(primary && primary !== platform && isValidCustomHost(primary));
}
