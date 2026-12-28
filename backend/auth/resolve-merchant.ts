import "server-only";

import type { User } from "@supabase/supabase-js";
import { normalizeEmail } from "@/lib/auth/email";
import { findAccountByEmail } from "@/lib/auth/store";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type MerchantAccount = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
};

/** Map a Supabase Auth user to the merchant `accounts` row (link auth_user_id when needed). */
export async function resolveMerchantFromSupabaseUser(user: User): Promise<MerchantAccount | null> {
  const db = supabaseAdmin();
  const { data: byAuth, error: byAuthError } = await db
    .from("accounts")
    .select("id, email, first_name, last_name")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (byAuthError) throw new Error(byAuthError.message);
  const email = normalizeEmail(user.email || "");
  const existing = email ? await findAccountByEmail(email) : null;

  if (byAuth && existing && byAuth.id !== existing.id) {
    const { shopIdsForAccount } = await import("@/lib/auth/store");
    const [authShops, emailShops] = await Promise.all([
      shopIdsForAccount(String(byAuth.id)),
      shopIdsForAccount(existing.id),
    ]);
    if (emailShops.length && !authShops.length) {
      await db.from("accounts").update({ auth_user_id: null }).eq("id", byAuth.id);
      await db.from("accounts").update({ auth_user_id: user.id }).eq("id", existing.id);
      return {
        id: existing.id,
        email: existing.email,
        first_name: existing.first_name,
        last_name: existing.last_name,
      };
    }
  }

  if (byAuth) {
    return {
      id: String(byAuth.id),
      email: String(byAuth.email),
      first_name: (byAuth.first_name as string | null) ?? null,
      last_name: (byAuth.last_name as string | null) ?? null,
    };
  }

  if (!email || !existing) return null;

  await db.from("accounts").update({ auth_user_id: user.id }).eq("id", existing.id);
  return {
    id: existing.id,
    email: existing.email,
    first_name: existing.first_name,
    last_name: existing.last_name,
  };
}
