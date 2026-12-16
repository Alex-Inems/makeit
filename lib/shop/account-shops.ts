import "server-only";

import { parseSellMode, type SellMode } from "@/lib/shop/onboarding";
import { shopIdsForAccount } from "@/lib/auth/store";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type ShopSlot = {
  sell_mode: SellMode;
  shop_id: string | null;
};

/** One physical + one digital shop per account. */
export async function sellModesOwnedByAccount(accountId: string): Promise<Record<SellMode, string | null>> {
  const ids = await shopIdsForAccount(accountId);
  const slots: Record<SellMode, string | null> = { store: null, digital: null };
  if (!ids.length) return slots;

  const db = supabaseAdmin();
  const { data } = await db.from("shop_settings").select("shop_id, onboarding, brand").in("shop_id", ids);
  for (const row of data ?? []) {
    const brand = row.brand && typeof row.brand === "object" ? (row.brand as Record<string, unknown>) : {};
    const onboarding = row.onboarding && typeof row.onboarding === "object" ? (row.onboarding as Record<string, unknown>) : {};
    const mode = parseSellMode(onboarding.sell_mode || brand.sell_mode);
    if (!slots[mode]) slots[mode] = String(row.shop_id);
  }

  // Shops missing settings default to physical so we don't allow a duplicate "store".
  for (const id of ids) {
    const claimed = slots.store === id || slots.digital === id;
    if (!claimed && !slots.store) slots.store = id;
  }
  return slots;
}

export async function assertCanCreateSellMode(accountId: string, sellMode: SellMode) {
  const slots = await sellModesOwnedByAccount(accountId);
  if (slots[sellMode]) {
    const label = sellMode === "digital" ? "digital store" : "physical store";
    throw new Error(`You already have a ${label}. Each account can have one of each.`);
  }
  const total = Number(Boolean(slots.store)) + Number(Boolean(slots.digital));
  if (total >= 2) {
    throw new Error("This account already has a physical store and a digital store.");
  }
}

export function openSellModeSlot(slots: Record<SellMode, string | null>): SellMode | null {
  if (!slots.store) return "store";
  if (!slots.digital) return "digital";
  return null;
}
