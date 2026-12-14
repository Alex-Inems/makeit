import { createHmac, timingSafeEqual } from "node:crypto";
import "server-only";

import { adminSecret } from "@/lib/env";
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

export function accountCookie() {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export function shopCookie() {
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  };
}

export function clearShopCookie() {
  return { name: SHOP_COOKIE, value: "", options: { path: "/", maxAge: 0 } };
}

export { ACCOUNT_COOKIE, SHOP_COOKIE };
