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

/** Merchant identity from Supabase email session only. */
export const getAccount = cache(async (): Promise<Account | null> => {
  if (!supabaseAuthConfigured()) return null;
  try {
    const { createServerSupabase } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return resolveMerchantFromSupabaseUser(data.user);
  } catch (error) {
    unstable_rethrow(error);
    console.error("[auth] getAccount", error);
    return null;
  }
});
