import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const GUEST_COOKIE = "makeit_guest";
export const CUSTOMER_EMAIL_COOKIE = "makeit_customer_email";

export type StoreVisitor = {
  guestToken: string;
  customerId: string | null;
};

export async function getGuestToken() {
  const jar = await cookies();
  return jar.get(GUEST_COOKIE)?.value ?? null;
}

export async function ensureGuestToken() {
  const existing = await getGuestToken();
  if (existing) return { token: existing, created: false };
  return { token: randomUUID(), created: true };
}

export function guestCookieOptions(maxAge = 60 * 60 * 24 * 365) {
  return { path: "/", httpOnly: true, sameSite: "lax" as const, maxAge };
}

export async function resolveStoreVisitor(shopId: string): Promise<StoreVisitor & { setGuestCookie: boolean }> {
  const jar = await cookies();
  const email = jar.get(CUSTOMER_EMAIL_COOKIE)?.value?.trim().toLowerCase() || "";
  let customerId: string | null = null;
  if (email) {
    const { data } = await supabaseAdmin()
      .from("customers")
      .select("id")
      .eq("shop_id", shopId)
      .eq("email", email)
      .maybeSingle();
    customerId = data?.id ?? null;
  }
  const guest = await ensureGuestToken();
  return { guestToken: guest.token, customerId, setGuestCookie: guest.created };
}

export function visitorFilter(visitor: StoreVisitor) {
  if (visitor.customerId) return { column: "customer_id" as const, value: visitor.customerId };
  return { column: "guest_token" as const, value: visitor.guestToken };
}
