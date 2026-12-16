import { cache } from "react";
import { cookies } from "next/headers";
import { ACCOUNT_COOKIE, ACCOUNT_HINT_COOKIE } from "./constants";
import { readAccountHint, readAccountId } from "./session";
import { findAccountById } from "./store";

export { isValidEmail, normalizeEmail } from "./email";

export type Account = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
};

/** Per-request memo — admin routes often call this more than once. */
export const getAccount = cache(async (): Promise<Account | null> => {
  try {
    const jar = await cookies();
    const id = readAccountId(jar.get(ACCOUNT_COOKIE)?.value);
    if (!id) return null;

    const hint = readAccountHint(jar.get(ACCOUNT_HINT_COOKIE)?.value);
    const fromHint =
      hint && hint.id === id
        ? { id: hint.id, email: hint.email, first_name: hint.first_name, last_name: hint.last_name }
        : null;

    // Signed hint is enough to authorize — covers Vercel isolate / DB replication lag.
    // Prefer DB row when it's already visible.
    try {
      const row = await findAccountById(id);
      if (row) {
        return { id: row.id, email: row.email, first_name: row.first_name, last_name: row.last_name };
      }
    } catch (error) {
      console.error("[auth] findAccountById", error);
    }

    if (fromHint) return fromHint;

    // Brief retry only when we have a cookie but no hint (older sessions).
    for (const wait of [200, 500]) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      try {
        const row = await findAccountById(id);
        if (row) {
          return { id: row.id, email: row.email, first_name: row.first_name, last_name: row.last_name };
        }
      } catch {
        /* keep trying */
      }
    }
    return null;
  } catch (error) {
    console.error("[auth] getAccount", error);
    return null;
  }
});
