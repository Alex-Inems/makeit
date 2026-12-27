import { createHmac, timingSafeEqual } from "node:crypto";
import "server-only";

import { cookies } from "next/headers";
import { adminSecret } from "@/lib/env";

export const PLATFORM_ADMIN_COOKIE = "yangaa_platform_admin";
const SESSION_VALUE = "yangaa-admin";
const MAX_AGE = 60 * 60 * 24 * 7;

function platformPassword() {
  return process.env.YANGAA_ADMIN_PASSWORD?.trim() || "1a2b3c";
}

function sign(value: string) {
  return createHmac("sha256", adminSecret()).update(`platform-admin:${value}`).digest("base64url");
}

export function platformAdminToken() {
  return `${SESSION_VALUE}.${sign(SESSION_VALUE)}`;
}

export function passwordMatches(input: string) {
  const expected = Buffer.from(platformPassword());
  const given = Buffer.from(input);
  if (expected.length !== given.length) {
    timingSafeEqual(expected, expected);
    return false;
  }
  return timingSafeEqual(expected, given);
}

export function readPlatformAdminToken(token: string | undefined | null) {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const value = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (value !== SESSION_VALUE) return false;
  const expected = sign(SESSION_VALUE);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function isPlatformAdmin() {
  const jar = await cookies();
  return readPlatformAdminToken(jar.get(PLATFORM_ADMIN_COOKIE)?.value);
}

export function platformAdminCookie() {
  return {
    name: PLATFORM_ADMIN_COOKIE,
    value: platformAdminToken(),
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  };
}
