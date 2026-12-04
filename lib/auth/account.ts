import { cookies } from "next/headers";
import { ACCOUNT_COOKIE } from "./constants";
import { readAccountId } from "./session";
import { findAccountById } from "./store";

export type Account = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function getAccount(): Promise<Account | null> {
  try {
    const jar = await cookies();
    const id = readAccountId(jar.get(ACCOUNT_COOKIE)?.value);
    if (!id) return null;
    const row = await findAccountById(id);
    if (!row) return null;
    return { id: row.id, email: row.email, first_name: row.first_name, last_name: row.last_name };
  } catch {
    return null;
  }
}
