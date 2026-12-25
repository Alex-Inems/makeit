import "server-only";

import { shopIdsForAccount } from "@/lib/auth/store";
import { deleteOwnedShop } from "@/lib/shop/delete-shop";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseAuthConfigured } from "@/lib/env";

/** Delete every store for this account, then the account (and Auth user if linked). */
export async function deleteAccountCompletely(accountId: string) {
  const db = supabaseAdmin();
  const { data: account, error: accountError } = await db
    .from("accounts")
    .select("id, auth_user_id, email")
    .eq("id", accountId)
    .maybeSingle();
  if (accountError) throw new Error(accountError.message);
  if (!account) throw new Error("Account not found");

  const shopIds = await shopIdsForAccount(accountId);
  for (const shopId of shopIds) {
    await deleteOwnedShop(accountId, shopId);
  }

  const { error: deleteError } = await db.from("accounts").delete().eq("id", accountId);
  if (deleteError) throw new Error(deleteError.message);

  if (supabaseAuthConfigured() && account.auth_user_id) {
    try {
      await supabaseAdmin().auth.admin.deleteUser(String(account.auth_user_id));
    } catch (error) {
      console.error("[account] auth user delete", error);
    }
  }

  return { email: account.email as string };
}
