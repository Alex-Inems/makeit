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

async function postgresReady() {
  if (postgres === true) return true;
  try {
    const { error } = await supabaseAdmin().from("accounts").select("id").limit(1);
    if (!error) {
      postgres = true;
      return true;
    }
    if (missingRelation(error)) postgres = false;
    return false;
  } catch {
    return false;
  }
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

export async function createAccount(input: { email: string; password_hash: string; first_name: string | null }) {
  const existing = await findAccountByEmail(input.email);
  if (existing) throw new Error("An account with that email already exists");
  try {
    if (await postgresReady()) {
      const { data, error } = await supabaseAdmin()
        .from("accounts")
        .insert({ email: input.email, password_hash: input.password_hash, first_name: input.first_name })
        .select("id, email, first_name, last_name, password_hash")
        .single();
      if (error) {
        if (error.code === "23505") throw new Error("An account with that email already exists");
        if (!isUnavailable(error)) throw new Error(error.message);
      } else {
        return data as AccountRecord;
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("already exists")) throw error;
    if (!allowFileFallback()) throw error instanceof Error ? error : new Error("Could not create account");
  }
  if (!allowFileFallback()) {
    throw new Error("Accounts are not set up. Run supabase/migrations/0004_accounts.sql in the project database.");
  }
  return fileCreateAccount(input);
}

export async function findAccountByEmail(email: string) {
  try {
    if (await postgresReady()) {
      const { data, error } = await supabaseAdmin()
        .from("accounts")
        .select("id, email, first_name, last_name, password_hash")
        .eq("email", email)
        .maybeSingle();
      if (!error) return (data as AccountRecord | null) ?? null;
      if (!isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (!allowFileFallback()) throw error;
  }
  if (!allowFileFallback()) return null;
  const db = await readFileDB();
  return db.accounts.find((row) => row.email === email) ?? null;
}

export async function findAccountById(id: string) {
  try {
    if (await postgresReady()) {
      const { data, error } = await supabaseAdmin().from("accounts").select("id, email, first_name, last_name, password_hash").eq("id", id).maybeSingle();
      if (!error) return (data as AccountRecord | null) ?? null;
      if (!isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (!allowFileFallback()) throw error;
  }
  if (!allowFileFallback()) return null;
  const db = await readFileDB();
  return db.accounts.find((row) => row.id === id) ?? null;
}

export async function shopIdsForAccount(accountId: string) {
  try {
    if (await postgresReady()) {
      const { data, error } = await supabaseAdmin().from("account_shops").select("shop_id").eq("account_id", accountId);
      if (!error) return (data ?? []).map((row) => row.shop_id as string);
      if (!isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (!allowFileFallback()) throw error;
  }
  if (!allowFileFallback()) return [];
  const db = await readFileDB();
  return db.memberships.filter((row) => row.account_id === accountId).map((row) => row.shop_id);
}

export async function linkAccountShop(accountId: string, shopId: string) {
  try {
    if (await postgresReady()) {
      const { error } = await supabaseAdmin().from("account_shops").insert({ account_id: accountId, shop_id: shopId, role: "owner" });
      if (!error) return;
      if (!isUnavailable(error)) throw new Error(error.message);
    }
  } catch (error) {
    if (!allowFileFallback()) throw error;
  }
  if (!allowFileFallback()) {
    throw new Error("Accounts are not set up. Run supabase/migrations/0004_accounts.sql in the project database.");
  }
  const db = await readFileDB();
  if (!db.memberships.some((row) => row.account_id === accountId && row.shop_id === shopId)) {
    db.memberships.push({ account_id: accountId, shop_id: shopId, role: "owner" });
    await writeFileDB(db);
  }
}
