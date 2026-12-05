import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ACCOUNT_COOKIE } from "@/lib/auth/constants";
import { incomingHost, isLocalHostname, platformBase, shopSlugFromHost } from "@/lib/shop/url";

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
  const base = platformBase(host);
  if (isLocalHostname(host) || base === "localhost") return withPort("localhost", port);
  return withPort(base, port);
}

function storeHost(request: NextRequest, slug: string) {
  const port = hostPort(request);
  const host = incomingHost(request.headers);
  const base = platformBase(host);
  if (isLocalHostname(host) || base === "localhost") return withPort(`${slug}.localhost`, port);
  return withPort(`${slug}.${base}`, port);
}

function withStoreHeaders(request: NextRequest, slug: string) {
  const headers = new Headers(request.headers);
  headers.set("x-makeit-store", slug);
  return headers;
}

function rewriteToStore(request: NextRequest, slug: string, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.searchParams.set("store", slug);
  return NextResponse.rewrite(url, { request: { headers: withStoreHeaders(request, slug) } });
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = incomingHost(request.headers);
  const hostSlug = shopSlugFromHost(host);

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
  if (!gated) return NextResponse.next();
  if (pathname.startsWith("/admin/login") || pathname.startsWith("/admin/signup")) return NextResponse.next();

  const cookie = request.cookies.get(ACCOUNT_COOKIE)?.value;
  if (!cookie) {
    const login = new URL("/admin/login", request.url);
    login.searchParams.set("from", pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
