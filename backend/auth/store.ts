import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type AccountRecord = {
  id: string;
  email: string;
  password_hash: string;
  first_name: string | null;
  last_name: string | null;
};

type FileDB = {
  accounts: AccountRecord[];
  memberships: Array<{ account_id: string; shop_id: string; role: string }>;
};

const filePath = path.join(process.cwd(), ".data", "auth.json");
let postgres: boolean | null = null;

function allowFileFallback() {
  return process.env.VERCEL !== "1" && process.env.NODE_ENV !== "production";
}

function missingRelation(error: { message?: string } | null) {
  const message = error?.message?.toLowerCase() ?? "";
  return message.includes("does not exist") || message.includes("schema cache");
}

function isUnavailable(error: { message?: string } | null) {
  const message = error?.message?.toLowerCase() ?? "";
  return (
    missingRelation(error) ||
    message.includes("fetch failed") ||
    message.includes("network") ||
    message.includes("timeout") ||
    message.includes("econn") ||
    message.includes("enotfound")
  );
}

async function readFileDB(): Promise<FileDB> {
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as FileDB;
  } catch {
    return { accounts: [], memberships: [] };
  }
}

async function writeFileDB(db: FileDB) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(db, null, 2));
}

async function fileCreateAccount(input: { email: string; password_hash: string; first_name: string | null }) {
  const db = await readFileDB();
  if (db.accounts.some((row) => row.email === input.email)) {
    throw new Error("An account with that email already exists");
  }
  const account: AccountRecord = {
    id: randomUUID(),
    email: input.email,
    password_hash: input.password_hash,
    first_name: input.first_name,
    last_name: null,
  };
  db.accounts.push(account);
  await writeFileDB(db);
  return account;
}

export async function createAccount(input: {
  email: string;
  password_hash: string;
  first_name: string | null;
  phone?: string | null;
  email_verified_at?: string | null;
}) {
  const row: Record<string, unknown> = {
    email: input.email,
    password_hash: input.password_hash,
    first_name: input.first_name,
  };
  if (input.phone !== undefined) row.phone = input.phone;
  if (input.email_verified_at !== undefined) row.email_verified_at = input.email_verified_at;

  try {
    // Skip readiness probe when already warm — saves a round trip on signup.
    if (postgres !== false) {
      let { data, error } = await supabaseAdmin()
        .from("accounts")
        .insert(row)
        .select("id, email, first_name, last_name, password_hash")
        .single();
      if (error && /email_verified_at|schema cache|does not exist/i.test(error.message) && "email_verified_at" in row) {
        delete row.email_verified_at;
        ({ data, error } = await supabaseAdmin()
          .from("accounts")
          .insert(row)
          .select("id, email, first_name, last_name, password_hash")
          .single());
      }
      if (!error && data) {
        postgres = true;
        return data as AccountRecord;
      }
      if (error?.code === "23505") throw new Error("An account with that email already exists");
      if (error && missingRelation(error)) postgres = false;
      else if (error && !isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) throw error;
    if (!allowFileFallback()) throw error instanceof Error ? error : new Error("Could not create account");
  }
  if (!allowFileFallback()) {
    throw new Error("Accounts are not set up. Run database/migrations/0004_accounts.sql in the project database.");
  }
  return fileCreateAccount(input);
}

function escapeIlike(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export async function findAccountByEmail(email: string) {
  const needle = email.trim().toLowerCase();
  const { pendingAccountByEmail } = await import("@/lib/auth/pending-signup");
  const pending = pendingAccountByEmail(needle);
  if (pending) return pending;
  try {
    if (postgres !== false) {
      const { data, error } = await supabaseAdmin()
        .from("accounts")
        .select("id, email, first_name, last_name, password_hash")
        .ilike("email", escapeIlike(needle))
        .limit(5);
      if (!error) {
        postgres = true;
        const rows = ((data ?? []) as AccountRecord[]).filter((row) => row.email.trim().toLowerCase() === needle);
        if (rows.length <= 1) return rows[0] ?? null;
        const ids = rows.map((row) => row.id);
        const { data: memberships } = await supabaseAdmin().from("account_shops").select("account_id").in("account_id", ids);
        const owned = new Set((memberships ?? []).map((row) => String(row.account_id)));
        return rows.find((row) => owned.has(row.id)) ?? rows[0];
      }
      if (missingRelation(error)) postgres = false;
      else if (!isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (!allowFileFallback()) throw error;
  }
  if (!allowFileFallback()) return null;
  const db = await readFileDB();
  return db.accounts.find((row) => row.email.trim().toLowerCase() === needle) ?? null;
}

export async function findAccountById(id: string) {
  const { pendingAccountById } = await import("@/lib/auth/pending-signup");
  const pending = pendingAccountById(id);
  if (pending) return pending;
  try {
    if (postgres !== false) {
      const { data, error } = await supabaseAdmin().from("accounts").select("id, email, first_name, last_name, password_hash").eq("id", id).maybeSingle();
      if (!error) {
        postgres = true;
        return (data as AccountRecord | null) ?? null;
      }
      if (missingRelation(error)) postgres = false;
      else if (!isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (!allowFileFallback()) throw error;
  }
  if (!allowFileFallback()) return null;
  const db = await readFileDB();
  return db.accounts.find((row) => row.id === id) ?? null;
}

async function ownedShopIdsByEmail(email: string) {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return [] as string[];
  const { data, error } = await supabaseAdmin().from("shops").select("id, email").ilike("email", normalized);
  if (error) throw new Error(error.message);
  return (data ?? [])
    .filter((row) => String(row.email || "").trim().toLowerCase() === normalized)
    .map((row) => String(row.id));
}

/** Reattach shops created during signup when membership rows were deferred and never written. */
async function repairAccountShopLinks(accountId: string, linked: string[]) {
  const account = await findAccountById(accountId);
  if (!account?.email) return linked;
  const owned = await ownedShopIdsByEmail(account.email);
  const missing = owned.filter((id) => !linked.includes(id));
  for (const shopId of missing) {
    await linkAccountShop(accountId, shopId);
  }
  return missing.length ? [...linked, ...missing] : linked;
}

export async function shopIdsForAccount(accountId: string) {
  try {
    if (postgres !== false) {
      const { data, error } = await supabaseAdmin().from("account_shops").select("shop_id").eq("account_id", accountId);
      if (!error) {
        postgres = true;
        const linked = (data ?? []).map((row) => row.shop_id as string);
        try {
          return await repairAccountShopLinks(accountId, linked);
        } catch (repairError) {
          console.error("[auth] repair account shops", repairError);
          return linked;
        }
      }
      if (missingRelation(error)) postgres = false;
      else if (!isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (!allowFileFallback()) throw error;
  }
  if (!allowFileFallback()) return [];
  const db = await readFileDB();
  return db.memberships.filter((row) => row.account_id === accountId).map((row) => row.shop_id);
}

const linkedShops = new Set<string>();

export async function linkAccountShop(accountId: string, shopId: string) {
  const key = `${accountId}:${shopId}`;
  if (linkedShops.has(key)) return;
  try {
    if (postgres !== false) {
      const { error } = await supabaseAdmin().from("account_shops").insert({ account_id: accountId, shop_id: shopId, role: "owner" });
      if (!error) {
        postgres = true;
        linkedShops.add(key);
        return;
      }
      if (/duplicate|23505|already exists/i.test(error.message)) {
        postgres = true;
        linkedShops.add(key);
        return;
      }
      if (missingRelation(error)) postgres = false;
      else if (!isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (!allowFileFallback()) throw error;
  }
  if (!allowFileFallback()) {
    throw new Error("Accounts are not set up. Run database/migrations/0004_accounts.sql in the project database.");
  }
  const db = await readFileDB();
  if (!db.memberships.some((row) => row.account_id === accountId && row.shop_id === shopId)) {
    db.memberships.push({ account_id: accountId, shop_id: shopId, role: "owner" });
    await writeFileDB(db);
  }
}
