import { BRAND_DOMAIN } from "@/lib/brand";

const STORE_BASES = [BRAND_DOMAIN, "makeit.test", "myshopify.test"];

export function hostnameOf(host: string | null | undefined) {
  return (host || "").split(":")[0].toLowerCase();
}

export function incomingHost(headers: Headers) {
  const raw = headers.get("x-forwarded-host") || headers.get("host") || "";
  return raw.split(",")[0]?.trim() || "";
}

export function isLocalHostname(hostname: string) {
  const host = hostnameOf(hostname);
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost");
}

export function shopSlugFromHost(host: string | null | undefined) {
  const hostname = hostnameOf(host);
  if (!hostname || hostname === "localhost" || hostname === "127.0.0.1") return "";
  if (hostname === BRAND_DOMAIN || hostname === `www.${BRAND_DOMAIN}` || hostname === "www.localhost") return "";
  const parts = hostname.split(".");
  if (parts[0] === "www") return "";
  if (parts.length >= 2 && parts.at(-1) === "localhost") return parts[0] ?? "";
  if (parts.length >= 3) {
    const base = parts.slice(-2).join(".");
    if (STORE_BASES.includes(base)) return parts[0] ?? "";
  }
  return "";
}

export function shopSlug(shop: { myshopify_domain?: string | null; primary_domain?: string | null }) {
  const host = shop.myshopify_domain || shop.primary_domain || "";
  return shopSlugFromHost(host) || hostnameOf(host).split(".")[0] || "";
}

export function slugFromStorePath(pathname: string) {
  const match = pathname.match(/^\/s\/([^/]+)/);
  return match?.[1] ?? "";
}

export function storefrontOrigin(slug: string) {
  if (!slug) return "";
  if (typeof window !== "undefined") {
    const { protocol, hostname, port } = window.location;
    if (isLocalHostname(hostname)) {
      return `${protocol}//${slug}.localhost${port ? `:${port}` : ""}`;
    }
    return `${protocol}//${slug}.${BRAND_DOMAIN}${port && port !== "80" && port !== "443" ? `:${port}` : ""}`;
  }
  if (process.env.NODE_ENV !== "production") {
    return `http://${slug}.localhost:${process.env.PORT || "3000"}`;
  }
  return `https://${slug}.${BRAND_DOMAIN}`;
}

export function storefrontPath(
  shop: { myshopify_domain?: string | null; primary_domain?: string | null } | string,
  rest = "",
) {
  const slug = typeof shop === "string" ? shop : shopSlug(shop);
  if (!slug) return rest || "/";
  const path = !rest || rest === "/" || rest === "/store" ? "" : rest.startsWith("/") ? rest : `/${rest}`;
  return `${storefrontOrigin(slug)}${path}`;
}

export function withStorePrefix(slug: string, href: string) {
  if (!href) return href;
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  const onStoreHost = typeof window !== "undefined" && Boolean(shopSlugFromHost(window.location.hostname));
  if (onStoreHost) {
    if (href.startsWith("/admin") || href.startsWith("/stores")) return "/";
    if (href === "/" || href === "/store") return "/";
    const nested = href.match(/^\/s\/[^/]+(\/.*)?$/);
    if (nested) return nested[1] || "/";
    return href.startsWith("/") ? href : `/${href}`;
  }
  if (!slug) return href;
  if (href.startsWith("/admin") || href.startsWith("/stores") || href === "/") return storefrontPath(slug);
  const nested = href.match(/^\/s\/([^/]+)(\/.*)?$/);
  if (nested) return `${storefrontOrigin(slug)}${nested[2] || ""}`;
  if (href === "/store") return storefrontPath(slug);
  return `${storefrontOrigin(slug)}${href.startsWith("/") ? href : `/${href}`}`;
}

export function hostsForSlug(slug: string) {
  return STORE_BASES.map((base) => `${slug}.${base}`);
}
