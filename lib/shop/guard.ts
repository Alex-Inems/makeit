import { getAccount } from "@/lib/auth/account";
import { unauthorized } from "@/lib/auth/admin";
import { friendlyStoreError } from "@/lib/storefront/errors";

export async function requireAdmin() {
  if (!(await getAccount())) return unauthorized();
  return null;
}

export function shopError(error: { message?: string } | null, fallback = "Request failed") {
  return Response.json({ error: error?.message || fallback }, { status: 400 });
}

/** Shopper-facing errors — plain language, no DB / schema noise. */
export function publicShopError(error: { message?: string } | null, fallback = "Something went wrong. Please try again.") {
  return Response.json({ error: friendlyStoreError(error?.message, fallback) }, { status: 400 });
}
