import "server-only";

import { shopIdsForAccount } from "@/lib/auth/store";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Permanently delete a shop the account owns. Cascades related commerce rows. */
export async function deleteOwnedShop(accountId: string, shopId: string) {
  const ids = await shopIdsForAccount(accountId);
  if (!ids.includes(shopId)) {
    throw new Error("Store not found");
  }
  const db = supabaseAdmin();
  const { error } = await db.from("shops").delete().eq("id", shopId);
  if (error) throw new Error(error.message);
  // Membership rows may remain if FK is not cascading from shops → account_shops.
  await db.from("account_shops").delete().eq("shop_id", shopId);
  const remaining = (await shopIdsForAccount(accountId)).filter((id) => id !== shopId);
  return { remainingShopIds: remaining };
}
