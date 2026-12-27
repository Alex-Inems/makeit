const LEGACY_STORE_BASES = ["lvh.me", "makeit.test"];
const PAAS_SUFFIXES = ["vercel.app", "now.sh"];
const LOCAL_STORE_DOMAIN = "lvh.me";

export function hostnameOf(host: string | null | undefined) {
  const raw = (host || "").trim().toLowerCase();
  if (!raw) return "";
  try {
    if (raw.includes("://")) return new URL(raw).hostname;
  } catch {
    /* not a URL */
  }
  return raw.split(",")[0]?.trim().split(":")[0] || "";
}

export function incomingHost(headers: Headers) {
  const raw = headers.get("x-forwarded-host") || headers.get("host") || "";
  return raw.split(",")[0]?.trim() || "";
}

export function configuredAppDomain() {
  return hostnameOf(process.env.NEXT_PUBLIC_APP_DOMAIN || process.env.VERCEL_PROJECT_PRODUCTION_URL || "");
}

/**
 * Paystack webhooks do not follow redirects. When the apex host 308s to www,
 * dashboard callback/webhook URLs must use the www origin.
 */
export function canonicalPublicOrigin(origin: string) {
  const trimmed = origin.trim().replace(/\/$/, "");
  try {
    const url = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    const apex = configuredAppDomain();
    if (apex && url.hostname === apex) url.hostname = `www.${apex}`;
    return url.origin;
  } catch {
    return trimmed;
  }
}

export function isLocalHostname(hostname: string) {
  const host = hostnameOf(hostname);
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".localhost") ||
    host === LOCAL_STORE_DOMAIN ||
    host.endsWith(`.${LOCAL_STORE_DOMAIN}`)
  );
}

export function platformBase(host: string | null | undefined) {
  const hostname = hostnameOf(host);
  if (!hostname || hostname === "127.0.0.1") return "localhost";
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return "localhost";
  if (hostname === LOCAL_STORE_DOMAIN || hostname === `www.${LOCAL_STORE_DOMAIN}` || hostname.endsWith(`.${LOCAL_STORE_DOMAIN}`)) {
    return LOCAL_STORE_DOMAIN;
  }
  const configured = configuredAppDomain();
  if (configured && (hostname === configured || hostname === `www.${configured}` || hostname.endsWith(`.${configured}`))) {
    return configured;
  }
  const parts = hostname.split(".");
  if (parts[0] === "www") return parts.slice(1).join(".") || hostname;
  for (const suffix of PAAS_SUFFIXES) {
    if (hostname === suffix) return hostname;
    if (!hostname.endsWith(`.${suffix}`)) continue;
    const rest = hostname.slice(0, -(suffix.length + 1));
    const labels = rest.split(".").filter(Boolean);
    if (labels.length <= 1) return hostname;
    return `${labels.slice(1).join(".")}.${suffix}`;
  }
  for (const suffix of knownApexes()) {
    if (hostname === suffix || hostname === `www.${suffix}`) return suffix;
    if (hostname.endsWith(`.${suffix}`)) return suffix;
  }
  if (parts.length <= 2) return hostname;
  return parts.slice(1).join(".");
}

export function currentPlatformBase(host?: string | null) {
  if (host) return platformBase(host);
  if (typeof window !== "undefined") return platformBase(window.location.hostname);
  const configured = configuredAppDomain();
  if (configured) return configured;
  const vercel = hostnameOf(process.env.VERCEL_URL);
  if (vercel) return platformBase(vercel);
  return "localhost";
}

export function shopSlugFromHost(host: string | null | undefined) {
  const hostname = hostnameOf(host);
  if (!hostname || hostname === "localhost" || hostname === "127.0.0.1") return "";
  if (hostname.startsWith("www.")) return "";
  const base = platformBase(hostname);
  if (!base || hostname === base) return "";
  if (hostname.endsWith(`.${base}`)) {
    const slug = hostname.slice(0, -(base.length + 1));
    if (slug && !slug.includes(".")) return slug;
  }
  return "";
}

export function shopSlug(shop: { shop_domain?: string | null; primary_domain?: string | null }) {
  const host = shop.shop_domain || shop.primary_domain || "";
  return shopSlugFromHost(host) || hostnameOf(host).split(".")[0] || "";
}

export function slugFromStorePath(pathname: string) {
  const match = pathname.match(/^\/s\/([^/]+)/);
  return match?.[1] ?? "";
}

function storeBase(base: string) {
  return base === "localhost" ? LOCAL_STORE_DOMAIN : base;
}

function originFromBase(slug: string, base: string, protocol: string, port: string) {
  const portPart = port && port !== "80" && port !== "443" ? `:${port}` : "";
  return `${protocol}//${slug}.${storeBase(base)}${portPart}`;
}

export function storefrontOrigin(slug: string, host?: string | null) {
  if (!slug) return "";
  if (typeof window !== "undefined") {
    const { protocol, hostname, port } = window.location;
    return originFromBase(slug, platformBase(hostname), protocol, port);
  }
  if (host) {
    const hostname = hostnameOf(host);
    const local = isLocalHostname(hostname);
    return originFromBase(slug, platformBase(hostname), local ? "http:" : "https:", host.match(/:(\d+)$/)?.[1] || (local ? process.env.PORT || "3000" : ""));
  }
  if (process.env.NODE_ENV !== "production") {
    return originFromBase(slug, "localhost", "http:", process.env.PORT || "3000");
  }
  const base = currentPlatformBase();
  return originFromBase(slug, base, base === "localhost" ? "http:" : "https:", "");
}

export function storefrontHost(shop: { shop_domain?: string | null; primary_domain?: string | null } | string, host?: string | null) {
  const slug = typeof shop === "string" ? shop : shopSlug(shop);
  if (!slug) return "";
  const base = storeBase(currentPlatformBase(host));
  return `${slug}.${base}`;
}

export function storefrontPath(
  shop: { shop_domain?: string | null; primary_domain?: string | null } | string,
  rest = "",
  host?: string | null,
) {
  const path = !rest || rest === "/" || rest === "/store" ? "" : rest.startsWith("/") ? rest : `/${rest}`;
  if (typeof shop !== "string") {
    const primary = hostnameOf(shop.primary_domain);
    const platform = hostnameOf(shop.shop_domain);
    const apex = configuredAppDomain();
    const isCustom =
      primary &&
      primary !== platform &&
      (!apex || (primary !== apex && !primary.endsWith(`.${apex}`))) &&
      !primary.endsWith(".lvh.me") &&
      primary !== "localhost";
    if (isCustom) return `https://${primary}${path}`;
  }
  const slug = typeof shop === "string" ? shop : shopSlug(shop);
  if (!slug) return rest || "/";
  return `${storefrontOrigin(slug, host)}${path}`;
}

export function withStorePrefix(slug: string, href: string) {
  if (!href) return href;
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  const onStoreHost = typeof window !== "undefined" && Boolean(shopSlugFromHost(window.location.hostname));
  if (onStoreHost) {
    if (href.startsWith("/dashboard") || href.startsWith("/stores")) return "/";
    if (href === "/" || href === "/store") return "/";
    const nested = href.match(/^\/s\/[^/]+(\/.*)?$/);
    if (nested) return nested[1] || "/";
    return href.startsWith("/") ? href : `/${href}`;
  }
  if (!slug) return href;
  if (href.startsWith("/dashboard") || href.startsWith("/stores") || href === "/") return storefrontPath(slug);
  const nested = href.match(/^\/s\/([^/]+)(\/.*)?$/);
  if (nested) return `${storefrontOrigin(slug)}${nested[2] || ""}`;
  if (href === "/store") return storefrontPath(slug);
  return `${storefrontOrigin(slug)}${href.startsWith("/") ? href : `/${href}`}`;
}

function knownApexes() {
  const bases = new Set(LEGACY_STORE_BASES);
  const configured = configuredAppDomain();
  if (configured) bases.add(configured);
  return bases;
}

export function hostsForSlug(slug: string, host?: string | null) {
  const bases = knownApexes();
  const vercel = hostnameOf(process.env.VERCEL_URL);
  if (vercel) bases.add(platformBase(vercel));
  if (host) bases.add(platformBase(host));
  bases.add(currentPlatformBase(host));
  return [...bases].map((base) => `${slug}.${storeBase(base)}`);
}

export function storeHostname(handle: string, extra?: string, host?: string | null) {
  const suffix = extra ? `-${extra}` : "";
  const base = storeBase(currentPlatformBase(host));
  return `${handle}${suffix}.${base}`;
}
