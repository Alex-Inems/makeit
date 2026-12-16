import { cache } from "react";
import { cookies } from "next/headers";
import { ACCOUNT_COOKIE, ACCOUNT_HINT_COOKIE } from "./constants";
import { resolveMerchantFromSupabaseUser } from "./resolve-merchant";
import { readAccountHint, readAccountId } from "./session";
import { findAccountById } from "./store";
import { supabaseAuthConfigured } from "@/lib/env/public";

export { isValidEmail, normalizeEmail } from "./email";

export type Account = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
};

async function fromMakeitCookie(): Promise<Account | null> {
  const jar = await cookies();
  const id = readAccountId(jar.get(ACCOUNT_COOKIE)?.value);
  if (!id) return null;

  const hint = readAccountHint(jar.get(ACCOUNT_HINT_COOKIE)?.value);
  const fromHint =
    hint && hint.id === id
      ? { id: hint.id, email: hint.email, first_name: hint.first_name, last_name: hint.last_name }
      : null;

  try {
    const row = await findAccountById(id);
    if (row) {
      return { id: row.id, email: row.email, first_name: row.first_name, last_name: row.last_name };
    }
  } catch (error) {
    console.error("[auth] findAccountById", error);
  }

  return fromHint;
}

/** Per-request memo — admin routes often call this more than once. */
export const getAccount = cache(async (): Promise<Account | null> => {
  try {
    // Prefer Supabase email session — durable across serverless, no custom pending bridge.
    if (supabaseAuthConfigured()) {
      try {
        const { createServerSupabase } = await import("@/lib/supabase/server");
        const supabase = await createServerSupabase();
        const { data, error } = await supabase.auth.getUser();
        if (!error && data.user) {
          const merchant = await resolveMerchantFromSupabaseUser(data.user);
          if (merchant) return merchant;
        }
      } catch (error) {
        console.error("[auth] supabase getUser", error);
      }
    }

    return fromMakeitCookie();
  } catch (error) {
    console.error("[auth] getAccount", error);
    return null;
  }
});
