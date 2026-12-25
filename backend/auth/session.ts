import { createHmac, timingSafeEqual } from "node:crypto";
import "server-only";

import { adminSecret } from "@/lib/env";
import { configuredAppDomain, hostnameOf, isLocalHostname } from "@/lib/shop/url";
import { ACCOUNT_COOKIE, ACCOUNT_HINT_COOKIE, SHOP_COOKIE } from "./constants";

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

export type AccountHint = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
};

/** Durable fallback for getAccount while signup provision is still committing. */
export function signAccountHint(account: AccountHint, ttlMs = 15 * 60_000) {
  const payload = Buffer.from(
    JSON.stringify({
      id: account.id,
      email: account.email,
      first_name: account.first_name,
      last_name: account.last_name,
      exp: Date.now() + ttlMs,
    }),
    "utf8",
  ).toString("base64url");
  const sig = createHmac("sha256", adminSecret()).update(`hint:${payload}`).digest("base64url");
  return `${payload}.${sig}`;
}

export function readAccountHint(token: string | undefined | null): AccountHint | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  let expected = "";
  try {
    expected = createHmac("sha256", adminSecret()).update(`hint:${payload}`).digest("base64url");
  } catch {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AccountHint & { exp?: number };
    if (!parsed?.id || !parsed?.email || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Date.now()) return null;
    return {
      id: String(parsed.id),
      email: String(parsed.email).toLowerCase(),
      first_name: parsed.first_name ?? null,
      last_name: parsed.last_name ?? null,
    };
  } catch {
    return null;
  }
}

/**
 * Share session across store subdomains only when the request is actually on the apex.
 * On localhost / preview hosts, omit Domain so the browser keeps a host-only cookie.
 */
function cookieDomain(requestHost?: string | null): string | undefined {
  const apex = configuredAppDomain();
  if (!apex || isLocalHostname(apex)) return undefined;
  if (apex.endsWith(".vercel.app") || apex.endsWith(".now.sh")) return undefined;

  const hostname = hostnameOf(requestHost || "");
  if (!hostname || isLocalHostname(hostname)) return undefined;
  if (hostname !== apex && hostname !== `www.${apex}` && !hostname.endsWith(`.${apex}`)) {
    return undefined;
  }
  return apex.startsWith(".") ? apex : `.${apex}`;
}

export function accountCookie(requestHost?: string | null) {
  const domain = cookieDomain(requestHost);
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && !isLocalHostname(requestHost || ""),
    maxAge: 60 * 60 * 24 * 30,
    ...(domain ? { domain } : {}),
  };
}

export function accountHintCookie(requestHost?: string | null) {
  const domain = cookieDomain(requestHost);
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && !isLocalHostname(requestHost || ""),
    maxAge: 60 * 15,
    ...(domain ? { domain } : {}),
  };
}

export function shopCookie(requestHost?: string | null) {
  const domain = cookieDomain(requestHost);
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && !isLocalHostname(requestHost || ""),
    maxAge: 60 * 60 * 24 * 365,
    ...(domain ? { domain } : {}),
  };
}

/** Shared merchant session cookie flags so onboarding, login, and admin stay on one host scope. */
export function supabaseAuthCookieOptions(
  requestHost?: string | null,
  options?: {
    path?: string;
    domain?: string;
    maxAge?: number;
    expires?: Date;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: boolean | "lax" | "strict" | "none";
  },
) {
  const domain = cookieDomain(requestHost);
  const secure = process.env.NODE_ENV === "production" && !isLocalHostname(requestHost || "");
  return {
    path: "/",
    sameSite: "lax" as const,
    ...options,
    ...(secure ? { secure: true } : {}),
    ...(domain ? { domain } : {}),
  };
}

function clearCookieOptions(requestHost?: string | null) {
  const domain = cookieDomain(requestHost);
  return {
    path: "/",
    maxAge: 0,
    ...(domain ? { domain } : {}),
  };
}

export function clearShopCookie(requestHost?: string | null) {
  return { name: SHOP_COOKIE, value: "", options: clearCookieOptions(requestHost) };
}

export function clearAccountCookie(requestHost?: string | null) {
  return { name: ACCOUNT_COOKIE, value: "", options: clearCookieOptions(requestHost) };
}

export function clearedSessionCookies(requestHost?: string | null) {
  return clearCookieOptions(requestHost);
}

/** Clear both host-only and apex-domain variants ( Domains can get stuck after env changes ). */
export function sessionClearVariants(requestHost?: string | null) {
  const base = { path: "/", maxAge: 0 as const };
  const domain = cookieDomain(requestHost);
  return domain ? [base, { ...base, domain }] : [base];
}

export { ACCOUNT_COOKIE, ACCOUNT_HINT_COOKIE, SHOP_COOKIE };
