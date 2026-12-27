import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { hasSupabaseAuthRequest } from "@/lib/auth/supabase-session";
import { findShopByHost } from "@/lib/shop/shop";
import {
  configuredAppDomain,
  hostnameOf,
  incomingHost,
  isLocalHostname,
  platformBase,
  shopSlug,
  shopSlugFromHost,
} from "@/lib/shop/url";

function hostPort(request: NextRequest) {
  const host = incomingHost(request.headers);
  return host.match(/:(\d+)$/)?.[1] || request.nextUrl.port || "";
}

function withPort(hostname: string, port: string) {
  return port ? `${hostname}:${port}` : hostname;
}

function platformHost(request: NextRequest) {
  const port = hostPort(request);
  const host = incomingHost(request.headers);
  if (isLocalHostname(host)) return withPort("localhost", port);
  return withPort(platformBase(host), port);
}

function storeHost(request: NextRequest, slug: string) {
  const port = hostPort(request);
  const host = incomingHost(request.headers);
  const base = platformBase(host);
  const store = base === "localhost" ? "lvh.me" : base;
  return withPort(`${slug}.${store}`, port);
}

function withPreviewHeader(request: NextRequest, headers = new Headers(request.headers)) {
  const preview = request.nextUrl.searchParams.get("preview_theme_id");
  if (preview) headers.set("x-makeit-preview-theme", preview);
  return headers;
}

function withStoreHeaders(request: NextRequest, slug: string) {
  const headers = withPreviewHeader(request);
  headers.set("x-makeit-store", slug);
  return headers;
}

function nextWithPreview(request: NextRequest) {
  const headers = withPreviewHeader(request);
  if (!request.nextUrl.searchParams.get("preview_theme_id")) return NextResponse.next();
  return NextResponse.next({ request: { headers } });
}

function withTemplateCookie(request: NextRequest, response: NextResponse) {
  const template = request.nextUrl.searchParams.get("template");
  if (template === "1" || template === "2") {
    response.cookies.set("yangaa_store_template", template, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 90 });
  }
  return response;
}

function rewriteToStore(request: NextRequest, slug: string, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.searchParams.set("store", slug);
  return withTemplateCookie(request, NextResponse.rewrite(url, { request: { headers: withStoreHeaders(request, slug) } }));
}

function isPlatformApex(hostname: string) {
  const apex = configuredAppDomain();
  if (!hostname) return true;
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  if (apex && (hostname === apex || hostname === `www.${apex}`)) return true;
  if (hostname === "lvh.me" || hostname === "www.lvh.me") return true;
  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = incomingHost(request.headers);
  const hostname = hostnameOf(host);
  let hostSlug = shopSlugFromHost(host);

  if (pathname.startsWith("/s/")) {
    const parts = pathname.split("/").filter(Boolean);
    const slug = parts[1];
    if (slug) {
      const restParts = parts.slice(2);
      const first = restParts[0] ?? "";
      const dest = first === "admin" || first === "stores" || first === "api" || restParts.length === 0 ? "/" : `/${restParts.join("/")}`;
      const url = request.nextUrl.clone();
      url.host = storeHost(request, slug);
      url.pathname = dest;
      url.searchParams.delete("store");
      return NextResponse.redirect(url);
    }
  }

  // Custom domain: resolve shop from Host when this isn't a platform subdomain.
  if (!hostSlug && hostname && !isPlatformApex(hostname)) {
    try {
      const shop = await findShopByHost(hostname);
      if (shop) hostSlug = shopSlug(shop);
    } catch {
      // Fall through to platform routing.
    }
  }

  if (hostSlug) {
    if (pathname.startsWith("/admin") || pathname.startsWith("/stores")) {
      const url = request.nextUrl.clone();
      url.host = platformHost(request);
      return NextResponse.redirect(url);
    }
    if (pathname.startsWith("/api")) {
      return NextResponse.next({ request: { headers: withStoreHeaders(request, hostSlug) } });
    }
    const dest = pathname === "/" ? "/store" : pathname;
    return rewriteToStore(request, hostSlug, dest);
  }

  const gated = pathname.startsWith("/admin") || pathname.startsWith("/stores");
  if (!gated) return withTemplateCookie(request, nextWithPreview(request));
  if (
    pathname.startsWith("/admin/login") ||
    pathname.startsWith("/admin/signup") ||
    pathname.startsWith("/admin/verify-email")
  ) {
    return nextWithPreview(request);
  }

  if (!hasSupabaseAuthRequest(request)) {
    const login = new URL("/admin/login", request.url);
    login.searchParams.set("from", pathname);
    return NextResponse.redirect(login);
  }
  return nextWithPreview(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
