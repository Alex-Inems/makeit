import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { adminSecret } from "@/lib/env";
import { publicAppOrigin } from "@/lib/shop/bachs";

export function unsubscribeToken(scope: string, email: string) {
  return createHmac("sha256", adminSecret())
    .update(`${scope}|${email.trim().toLowerCase()}`)
    .digest("hex")
    .slice(0, 40);
}

export function unsubscribeUrl(scope: string, email: string) {
  const clean = email.trim().toLowerCase();
  const token = unsubscribeToken(scope, clean);
  const url = new URL("/unsubscribe", publicAppOrigin());
  url.searchParams.set("s", scope);
  url.searchParams.set("e", clean);
  url.searchParams.set("t", token);
  return url.toString();
}

export function unsubscribeTokenMatches(scope: string, email: string, token: string) {
  const expected = unsubscribeToken(scope, email);
  const given = token.trim();
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
