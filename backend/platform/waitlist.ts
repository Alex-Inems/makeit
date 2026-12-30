import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { isValidEmail, normalizeEmail } from "@/lib/auth/email";
import { WAITLIST_COUNT_BASE } from "@/lib/platform/waitlist-launch";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type WaitlistLead = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  sells_already: boolean;
  created_at: string;
};

export type WaitlistInput = {
  fullName: string;
  email: string;
  phone: string;
  sellsAlready: boolean;
};

const filePath = path.join(process.cwd(), ".data", "waitlist.json");
const STORAGE_BUCKET = "waitlist-leads";
let postgres: boolean | null = null;

function allowFileFallback() {
  return process.env.VERCEL !== "1" && process.env.NODE_ENV !== "production";
}

function missingRelation(error: { message?: string } | null) {
  const message = error?.message?.toLowerCase() ?? "";
  return message.includes("does not exist") || message.includes("schema cache");
}

function digitsOnly(value: string) {
  return value.replace(/\D+/g, "");
}

export function parseWaitlistInput(body: {
  fullName?: string;
  email?: string;
  phone?: string;
  sellsAlready?: boolean | string;
}): { ok: true; value: WaitlistInput } | { ok: false; error: string } {
  const fullName = String(body.fullName || "").trim().replace(/\s+/g, " ");
  const email = normalizeEmail(String(body.email || ""));
  const phone = digitsOnly(String(body.phone || ""));
  const sellsAlready = body.sellsAlready === true || body.sellsAlready === "true" || body.sellsAlready === "yes";

  if (fullName.length < 2 || fullName.length > 80) return { ok: false, error: "Enter your full name." };
  if (!isValidEmail(email)) return { ok: false, error: "Enter a full email, like you@business.com." };
  if (phone.length < 10 || phone.length > 15) return { ok: false, error: "Enter a valid WhatsApp or phone number." };
  return { ok: true, value: { fullName, email, phone, sellsAlready } };
}

async function readFileLeads(): Promise<WaitlistLead[]> {
  try {
    const parsed = JSON.parse(await readFile(filePath, "utf8")) as { leads?: WaitlistLead[] };
    return Array.isArray(parsed.leads) ? parsed.leads : [];
  } catch {
    return [];
  }
}

async function writeFileLeads(leads: WaitlistLead[]) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify({ leads }, null, 2));
}

function asLead(row: Record<string, unknown>): WaitlistLead {
  return {
    id: String(row.id),
    full_name: String(row.full_name || ""),
    email: String(row.email || ""),
    phone: String(row.phone || ""),
    sells_already: Boolean(row.sells_already),
    created_at: String(row.created_at || new Date().toISOString()),
  };
}

function leadFromInput(input: WaitlistInput, existing?: WaitlistLead | null): WaitlistLead {
  return {
    id: existing?.id || randomUUID(),
    full_name: input.fullName,
    email: input.email,
    phone: input.phone,
    sells_already: input.sellsAlready,
    created_at: existing?.created_at || new Date().toISOString(),
  };
}

function storagePath(email: string) {
  return `${encodeURIComponent(email)}.json`;
}

async function ensureStorageBucket() {
  const db = supabaseAdmin();
  const { data } = await db.storage.listBuckets();
  if ((data ?? []).some((bucket) => bucket.name === STORAGE_BUCKET)) return;
  const created = await db.storage.createBucket(STORAGE_BUCKET, { public: false });
  if (created.error && !/already exists/i.test(created.error.message)) {
    throw new Error(created.error.message);
  }
}

async function readStorageLead(email: string) {
  const { data, error } = await supabaseAdmin().storage.from(STORAGE_BUCKET).download(storagePath(email));
  if (error || !data) return null;
  try {
    return asLead(JSON.parse(await data.text()) as Record<string, unknown>);
  } catch {
    return null;
  }
}

async function saveStorageLead(lead: WaitlistLead) {
  await ensureStorageBucket();
  const body = JSON.stringify(lead);
  const { error } = await supabaseAdmin()
    .storage.from(STORAGE_BUCKET)
    .upload(storagePath(lead.email), body, { upsert: true, contentType: "application/json" });
  if (error) throw new Error(error.message);
}

async function listStorageLeads(): Promise<WaitlistLead[]> {
  await ensureStorageBucket();
  const { data, error } = await supabaseAdmin().storage.from(STORAGE_BUCKET).list("", { limit: 1000 });
  if (error) throw new Error(error.message);
  const files = (data ?? []).filter((file) => file.name.endsWith(".json"));
  const leads = await Promise.all(
    files.map(async (file) => {
      const email = decodeURIComponent(file.name.replace(/\.json$/i, ""));
      return readStorageLead(email);
    }),
  );
  return leads.filter((lead): lead is WaitlistLead => Boolean(lead)).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

async function saveFallbackLead(input: WaitlistInput) {
  if (allowFileFallback()) {
    const leads = await readFileLeads();
    const existing = leads.find((lead) => lead.email === input.email);
    const saved = leadFromInput(input, existing);
    const next = existing ? leads.map((lead) => (lead.email === input.email ? saved : lead)) : [saved, ...leads];
    await writeFileLeads(next);
    return saved;
  }
  const existing = await readStorageLead(input.email);
  const saved = leadFromInput(input, existing);
  await saveStorageLead(saved);
  return saved;
}

async function listFallbackLeads() {
  if (allowFileFallback()) {
    const leads = await readFileLeads();
    return leads.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  return listStorageLeads();
}

export async function saveWaitlistLead(input: WaitlistInput): Promise<WaitlistLead> {
  try {
    if (postgres !== false) {
      const { data, error } = await supabaseAdmin()
        .from("waitlist")
        .upsert(
          {
            full_name: input.fullName,
            email: input.email,
            phone: input.phone,
            sells_already: input.sellsAlready,
          },
          { onConflict: "email" },
        )
        .select("id, full_name, email, phone, sells_already, created_at")
        .single();
      if (!error && data) {
        postgres = true;
        return asLead(data as Record<string, unknown>);
      }
      if (error && missingRelation(error)) postgres = false;
      else if (error) throw new Error(error.message);
    }
  } catch (error) {
    if (postgres !== false) throw error instanceof Error ? error : new Error("Could not save waitlist details");
  }

  return saveFallbackLead(input);
}

export async function waitlistPublicCount() {
  const leads = await listWaitlistLeads();
  return WAITLIST_COUNT_BASE + leads.length;
}

export async function listWaitlistLeads(): Promise<WaitlistLead[]> {
  try {
    if (postgres !== false) {
      const { data, error } = await supabaseAdmin()
        .from("waitlist")
        .select("id, full_name, email, phone, sells_already, created_at")
        .order("created_at", { ascending: false });
      if (!error) {
        postgres = true;
        return (data ?? []).map((row) => asLead(row as Record<string, unknown>));
      }
      if (error && missingRelation(error)) postgres = false;
      else if (error) throw new Error(error.message);
    }
  } catch (error) {
    if (postgres !== false) throw error instanceof Error ? error : new Error("Could not load waitlist");
  }

  return listFallbackLeads();
}
