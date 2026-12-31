import { shopSlugFromHost, slugFromStorePath } from "@/lib/shop/url";

export function currentStoreSlug(pathname?: string, hostname?: string) {
  const path = typeof window !== "undefined" ? window.location.pathname : pathname ?? "";
  const host = typeof window !== "undefined" ? window.location.hostname : hostname ?? "";
  return shopSlugFromHost(host) || slugFromStorePath(path);
}

export function storeHref(href: string, _pathname?: string, preview?: string | null) {
  if (!href) return "/";
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  if (href.startsWith("/dashboard") || href.startsWith("/stores") || href === "/store") return "/";
  const nested = href.match(/^\/s\/[^/]+(\/.*)?$/);
  if (nested) return nested[1] || "/";
  const path = href === "/" ? "/" : href.startsWith("/") ? href : `/${href}`;
  const look =
    arguments.length >= 3
      ? preview
      : typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("preview_template")
        : null;
  if (!look) return path;
  const url = new URL(path, "http://makeit.local");
  url.searchParams.set("preview_template", look);
  return `${url.pathname}${url.search}`;
}

export function storeApiUrl(input: string, pathname?: string, storeSlug?: string | null) {
  const slug = (storeSlug || "").trim().toLowerCase() || currentStoreSlug(pathname);
  if (input.startsWith("http://") || input.startsWith("https://")) return input;
  const url = new URL(input, "http://makeit.local");
  if (slug) url.searchParams.set("store", slug);
  if (typeof window !== "undefined") {
    const preview = new URLSearchParams(window.location.search).get("preview_theme_id");
    if (preview) url.searchParams.set("preview_theme_id", preview);
    const look = new URLSearchParams(window.location.search).get("preview_template");
    if (look) url.searchParams.set("preview_template", look);
  }
  return `${url.pathname}${url.search}`;
}

export function storeFetch(input: string, init?: RequestInit, pathname?: string, storeSlug?: string | null) {
  const slug = (storeSlug || "").trim().toLowerCase() || currentStoreSlug(pathname);
  const headers = new Headers(init?.headers);
  if (slug) headers.set("x-makeit-store", slug);
  return fetch(storeApiUrl(input, pathname, slug), {
    credentials: "same-origin",
    ...init,
    headers,
  });
}
