import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { adminSecret } from "@/lib/env";

export function orderReturnToken(orderId: string) {
  return createHmac("sha256", adminSecret())
    .update(`order-return|${orderId}`)
    .digest("hex")
    .slice(0, 32);
}

export function orderReturnTokenMatches(orderId: string, token: string) {
  const expected = orderReturnToken(orderId);
  const given = token.trim();
  if (!given || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
