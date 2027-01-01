import { cache } from "react";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { resolveMerchantFromSupabaseUser } from "./resolve-merchant";
import { supabaseAuthConfigured } from "@/lib/env/public";

const AUTH_CACHE_MS = 15_000;
const recentUsers = new Map<string, { at: number; user: User }>();
const recentAccounts = new Map<string, { at: number; account: Account }>();

export { isValidEmail, normalizeEmail } from "./email";

export type Account = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
};

/** Signed-in Supabase user, even when no merchant accounts row exists yet. */
export const getAuthUser = cache(async () => {
  if (!supabaseAuthConfigured()) return null;
  try {
    const jar = await cookies();
    const token = jar.getAll().find((item) => item.name.startsWith("sb-") && item.name.endsWith("-auth-token"))?.value || "";
    const cachedUser = token ? recentUsers.get(token) : undefined;
    if (cachedUser && Date.now() - cachedUser.at < AUTH_CACHE_MS) return cachedUser.user;
    const { createServerSupabase } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    if (token) recentUsers.set(token, { at: Date.now(), user: data.user });
    return data.user;
  } catch (error) {
    unstable_rethrow(error);
    console.error("[auth] getAuthUser", error);
    return null;
  }
});

/** Merchant identity from Supabase email session only. */
export const getAccount = cache(async (): Promise<Account | null> => {
  const user = await getAuthUser();
  if (!user) return null;
  const cachedAccount = recentAccounts.get(user.id);
  if (cachedAccount && Date.now() - cachedAccount.at < AUTH_CACHE_MS) return cachedAccount.account;
  try {
    const account = await resolveMerchantFromSupabaseUser(user);
    if (account) recentAccounts.set(user.id, { at: Date.now(), account });
    return account;
  } catch (error) {
    unstable_rethrow(error);
    console.error("[auth] getAccount", error);
    return null;
  }
});
