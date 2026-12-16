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

/** Basic structure check: local@domain.tld — not a deliverability probe. */
export function isValidEmail(value: string) {
  const email = normalizeEmail(value);
  if (!email || email.length > 254) return false;
  if (email.includes("..") || email.startsWith(".") || email.endsWith(".")) return false;
  // local@domain with a real-looking TLD (e.g. you@email.com)
  return /^[a-z0-9](?:[a-z0-9_'+\-.]*[a-z0-9])?@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(
    email,
  );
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
