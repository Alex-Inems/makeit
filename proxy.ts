import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { hasSupabaseAuthRequest } from "@/lib/auth/supabase-session";
import { authEnterPath, isMobileUserAgent } from "@/lib/auth/enter";
import { WAITLIST_LAUNCH, WAITLIST_PATH } from "@/lib/platform/waitlist-launch";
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
  headers.set("x-makeit-path", request.nextUrl.pathname);
  const preview = request.nextUrl.searchParams.get("preview_theme_id");
  if (preview) headers.set("x-makeit-preview-theme", preview);
  const look = request.nextUrl.searchParams.get("preview_template");
  if (look) headers.set("x-makeit-preview-template", look);
  return headers;
}

function withStoreHeaders(request: NextRequest, slug: string) {
  const headers = withPreviewHeader(request);
  headers.set("x-makeit-store", slug);
  return headers;
}

function nextWithPreview(request: NextRequest) {
  const headers = withPreviewHeader(request);
  if (!request.nextUrl.searchParams.get("preview_theme_id") && !request.nextUrl.searchParams.get("preview_template")) {
    return NextResponse.next();
  }
  return NextResponse.next({ request: { headers } });
}

function rewriteToStore(request: NextRequest, slug: string, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.searchParams.set("store", slug);
  return NextResponse.rewrite(url, { request: { headers: withStoreHeaders(request, slug) } });
}

function requestProtocol(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded === "https" || forwarded === "http") return `${forwarded}:`;
  return request.nextUrl.protocol === "https:" ? "https:" : "http:";
}

function redirectToHost(request: NextRequest, host: string, pathname = request.nextUrl.pathname) {
  const dest = `${requestProtocol(request)}//${host}${pathname}${request.nextUrl.search}`;
  const current = incomingHost(request.headers);
  if (!current || current === host || hostnameOf(current) === hostnameOf(host)) {
    return NextResponse.redirect(dest);
  }
  const safe = dest.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return new NextResponse(
    `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${safe}"><title>Redirecting</title></head><body><p><a href="${safe}">Continue</a></p><script>location.replace(${JSON.stringify(dest)})</script></body></html>`,
    { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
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

  if (
    pathname === "/admin" ||
    pathname === "/admin/stores" ||
    pathname.startsWith("/admin/stores/") ||
    pathname === "/admin/orders" ||
    pathname === "/admin/merchants" ||
    pathname === "/admin/waitlist" ||
    pathname.startsWith("/admin/waitlist/") ||
    pathname === "/admin/mail" ||
    pathname.startsWith("/admin/mail/")
  ) {
    if (hostSlug || (hostname && !isPlatformApex(hostname))) {
      return redirectToHost(request, platformHost(request), pathname);
    }
    return nextWithPreview(request);
  }

  if (pathname.startsWith("/admin/")) {
    const nextPath = `/dashboard${pathname.slice("/admin".length)}`;
    const destHost =
      hostSlug || (hostname && !isPlatformApex(hostname)) ? platformHost(request) : withPort(hostname || "localhost", hostPort(request));
    return redirectToHost(request, destHost, nextPath);
  }

  if (pathname.startsWith("/s/")) {
    const parts = pathname.split("/").filter(Boolean);
    const slug = parts[1];
    if (slug) {
      const restParts = parts.slice(2);
      const first = restParts[0] ?? "";
      const dest =
        first === "admin" || first === "dashboard" || first === "stores" || first === "api" || restParts.length === 0
          ? "/"
          : `/${restParts.join("/")}`;
      const search = new URLSearchParams(request.nextUrl.searchParams);
      search.delete("store");
      const query = search.toString();
      return NextResponse.redirect(`${requestProtocol(request)}//${storeHost(request, slug)}${dest}${query ? `?${query}` : ""}`);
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
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/stores")) {
      return redirectToHost(request, platformHost(request));
    }
    if (pathname.startsWith("/api")) {
      return NextResponse.next({ request: { headers: withStoreHeaders(request, hostSlug) } });
    }
    const dest = pathname === "/" ? "/store" : pathname;
    return rewriteToStore(request, hostSlug, dest);
  }

  if (WAITLIST_LAUNCH && pathname === "/") {
    return NextResponse.redirect(new URL(WAITLIST_PATH, request.url));
  }
  if (WAITLIST_LAUNCH && pathname.startsWith("/dashboard/signup")) {
    return NextResponse.redirect(new URL(WAITLIST_PATH, request.url));
  }

  const gated = pathname.startsWith("/dashboard") || pathname.startsWith("/stores");
  if (!gated) return nextWithPreview(request);
  if (
    pathname.startsWith("/dashboard/login") ||
    pathname.startsWith("/dashboard/signup") ||
    pathname.startsWith("/dashboard/verify-email")
  ) {
    return nextWithPreview(request);
  }

  if (!hasSupabaseAuthRequest(request)) {
    if (WAITLIST_LAUNCH && pathname.startsWith("/dashboard")) {
      return NextResponse.redirect(new URL(WAITLIST_PATH, request.url));
    }
    return NextResponse.redirect(new URL("/dashboard/login", request.url));
  }

  const mobile = isMobileUserAgent(request.headers.get("user-agent"));
  const html = (request.headers.get("accept") || "").includes("text/html");
  const entered = request.cookies.get("yangaa_entered")?.value === "1";
  if (
    mobile &&
    html &&
    !entered &&
    request.method === "GET" &&
    pathname.startsWith("/dashboard") &&
    !pathname.startsWith("/dashboard/enter")
  ) {
    const next = `${pathname}${request.nextUrl.search}`;
    return NextResponse.redirect(new URL(authEnterPath(next), request.url));
  }
  return nextWithPreview(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
