import { createHmac, timingSafeEqual } from "node:crypto";
import "server-only";

import { adminSecret } from "@/lib/env";
import { configuredAppDomain, isLocalHostname } from "@/lib/shop/url";
import { ACCOUNT_COOKIE, SHOP_COOKIE } from "./constants";

export function signAccountId(id: string) {
  const sig = createHmac("sha256", adminSecret()).update(id).digest("base64url");
  return `${id}.${sig}`;
}

export function readAccountId(token: string | undefined | null) {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot < 1) return null;
  const id = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  let expected = "";
  try {
    expected = createHmac("sha256", adminSecret()).update(id).digest("base64url");
  } catch {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return null;
  if (!timingSafeEqual(a, b)) return null;
  return id;
}

/** Share session across store subdomains (shop.app.com + app.com). */
function cookieDomain(): string | undefined {
  const host = configuredAppDomain();
  if (!host || isLocalHostname(host)) return undefined;
  if (host.endsWith(".vercel.app") || host.endsWith(".now.sh")) return undefined;
  return host.startsWith(".") ? host : `.${host}`;
}

export function accountCookie() {
  const domain = cookieDomain();
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    ...(domain ? { domain } : {}),
  };
}

export function shopCookie() {
  const domain = cookieDomain();
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    ...(domain ? { domain } : {}),
  };
}

function clearCookieOptions() {
  const domain = cookieDomain();
  return {
    path: "/",
    maxAge: 0,
    ...(domain ? { domain } : {}),
  };
}

export function clearShopCookie() {
  return { name: SHOP_COOKIE, value: "", options: clearCookieOptions() };
}

export function clearAccountCookie() {
  return { name: ACCOUNT_COOKIE, value: "", options: clearCookieOptions() };
}

export function clearedSessionCookies() {
  return clearCookieOptions();
}

export { ACCOUNT_COOKIE, SHOP_COOKIE };
