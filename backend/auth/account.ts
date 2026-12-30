import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { resolveMerchantFromSupabaseUser } from "./resolve-merchant";
import { supabaseAuthConfigured } from "@/lib/env/public";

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
    const { createServerSupabase } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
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
  try {
    return await resolveMerchantFromSupabaseUser(user);
  } catch (error) {
    unstable_rethrow(error);
    console.error("[auth] getAccount", error);
    return null;
  }
});
