import "server-only";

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

export async function destinationAfterLogin(accountId: string, next?: string | null) {
  const shopIds = await shopIdsForAccount(accountId);
  if (!shopIds.length) return "/stores/new";
  const safeNext = String(next || "").trim();
  if (
    safeNext.startsWith("/") &&
    !safeNext.startsWith("//") &&
    !safeNext.startsWith("/dashboard/login") &&
    !safeNext.startsWith("/dashboard/signup") &&
    safeNext !== "/dashboard/setup"
  ) {
    return safeNext;
  }
  const shopId = await shopIdAfterLogin(accountId);
  if (!shopId) return "/stores/new";
  const { data } = await supabaseAdmin().from("shop_settings").select("onboarding").eq("shop_id", shopId).maybeSingle();
  return needsOnboarding(data?.onboarding) ? "/dashboard/setup" : "/dashboard";
}
