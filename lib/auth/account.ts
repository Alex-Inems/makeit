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

async function loadAccountById(id: string, hint: Account | null): Promise<Account | null> {
  let row = await findAccountById(id);
  if (!row) {
    for (const wait of [150, 350, 700]) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      row = await findAccountById(id);
      if (row) break;
    }
  }
  if (row) {
    return { id: row.id, email: row.email, first_name: row.first_name, last_name: row.last_name };
  }
  // Signed hint covers serverless gaps while the accounts row is still committing.
  if (hint && hint.id === id) return hint;
  return null;
}

/** Per-request memo — admin routes often call this more than once. */
export const getAccount = cache(async (): Promise<Account | null> => {
  try {
    const jar = await cookies();
    const id = readAccountId(jar.get(ACCOUNT_COOKIE)?.value);
    if (!id) return null;
    const hint = readAccountHint(jar.get(ACCOUNT_HINT_COOKIE)?.value);
    const hintAccount =
      hint && hint.id === id
        ? { id: hint.id, email: hint.email, first_name: hint.first_name, last_name: hint.last_name }
        : null;
    return loadAccountById(id, hintAccount);
  } catch {
    return null;
  }
});
