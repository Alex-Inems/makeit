import { shopSlugFromHost, slugFromStorePath } from "@/lib/shop/url";

export function currentStoreSlug(pathname?: string, hostname?: string) {
  const path = typeof window !== "undefined" ? window.location.pathname : pathname ?? "";
  const host = typeof window !== "undefined" ? window.location.hostname : hostname ?? "";
  return shopSlugFromHost(host) || slugFromStorePath(path);
}

export function storeHref(href: string, _pathname?: string) {
  if (!href) return "/";
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  if (href.startsWith("/admin") || href.startsWith("/stores") || href === "/store") return "/";
  const nested = href.match(/^\/s\/[^/]+(\/.*)?$/);
  if (nested) return nested[1] || "/";
  if (href === "/") return "/";
  return href.startsWith("/") ? href : `/${href}`;
}

export function storeApiUrl(input: string, pathname?: string) {
  const slug = currentStoreSlug(pathname);
  if (!slug || input.startsWith("http://") || input.startsWith("https://")) return input;
  const url = new URL(input, "http://makeit.local");
  url.searchParams.set("store", slug);
  return `${url.pathname}${url.search}`;
}

export function storeFetch(input: string, init?: RequestInit, pathname?: string) {
  const slug = currentStoreSlug(pathname);
  const headers = new Headers(init?.headers);
  if (slug) headers.set("x-makeit-store", slug);
  return fetch(storeApiUrl(input, pathname), { ...init, headers });
}
