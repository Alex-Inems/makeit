import "server-only";

import { isMobileUserAgent, postAuthPath } from "@/lib/auth/enter";
import { shopIdsForAccount } from "@/lib/auth/store";
import { needsOnboarding } from "@/lib/shop/onboarding";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function shopIdAfterLogin(accountId: string) {
  const shopIds = await shopIdsForAccount(accountId);
  if (!shopIds.length) return null;
  const { data } = await supabaseAdmin().from("shop_settings").select("shop_id, onboarding").in("shop_id", shopIds);
  const rows = data ?? [];
  return (
    shopIds.find((id) => {
      const row = rows.find((item) => item.shop_id === id);
      return !needsOnboarding(row?.onboarding);
    }) ?? shopIds[0]
  );
}

export async function destinationAfterLogin(_accountId: string, next?: string | null, userAgent?: string | null) {
  const mobile = isMobileUserAgent(userAgent);
  const safeNext = String(next || "").trim();
  if (
    safeNext.startsWith("/") &&
    !safeNext.startsWith("//") &&
    !safeNext.startsWith("/dashboard/login") &&
    !safeNext.startsWith("/dashboard/signup") &&
    safeNext !== "/dashboard/setup" &&
    safeNext !== "/stores/new"
  ) {
    return postAuthPath(safeNext, mobile);
  }
  return postAuthPath("/dashboard", mobile);
}
