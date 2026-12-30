import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { WAITLIST_COUNT_BASE } from "@/lib/platform/waitlist-launch";
import { parseWaitlistInput, type WaitlistFieldErrors, type WaitlistInput } from "@/lib/platform/waitlist-input";
import { supabaseAdmin } from "@/lib/supabase/admin";

export { parseWaitlistInput };
export type { WaitlistFieldErrors, WaitlistInput };

export type WaitlistLead = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  sells_already: boolean;
  message_sent: boolean;
  message_sent_at: string | null;
  created_at: string;
};

const filePath = path.join(process.cwd(), ".data", "waitlist.json");
const STORAGE_BUCKET = "waitlist-leads";
const STATUS_PATH = "flags.json";
let postgres: boolean | null = null;

function allowFileFallback() {
  return process.env.VERCEL !== "1" && process.env.NODE_ENV !== "production";
}

function missingRelation(error: { message?: string } | null) {
  const message = error?.message?.toLowerCase() ?? "";
  return message.includes("does not exist") || message.includes("schema cache");
}

function missingMessageColumn(error: { message?: string } | null) {
  const message = error?.message?.toLowerCase() ?? "";
  return message.includes("message_sent") && missingRelation(error);
}

const LEAD_COLUMNS = "id, full_name, email, phone, sells_already, message_sent, message_sent_at, created_at";
const LEGACY_LEAD_COLUMNS = "id, full_name, email, phone, sells_already, created_at";

export class WaitlistTakenError extends Error {
  errors: WaitlistFieldErrors;

  constructor(errors: WaitlistFieldErrors) {
    super(Object.values(errors)[0] || "Already on the waitlist");
    this.name = "WaitlistTakenError";
    this.errors = errors;
  }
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
    message_sent: Boolean(row.message_sent),
    message_sent_at: row.message_sent_at ? String(row.message_sent_at) : null,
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
    message_sent: existing?.message_sent ?? false,
    message_sent_at: existing?.message_sent_at ?? null,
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

function takenErrors(leads: WaitlistLead[], input: WaitlistInput): WaitlistFieldErrors {
  const errors: WaitlistFieldErrors = {};
  if (leads.some((lead) => lead.email === input.email)) errors.email = "This email is already on the waitlist.";
  if (leads.some((lead) => lead.phone === input.phone)) errors.phone = "This phone number is already on the waitlist.";
  return errors;
}

async function saveFallbackLead(input: WaitlistInput) {
  const leads = await listFallbackLeads();
  const taken = takenErrors(leads, input);
  if (Object.keys(taken).length) throw new WaitlistTakenError(taken);
  const saved = leadFromInput(input);
  if (allowFileFallback()) {
    await writeFileLeads([saved, ...leads]);
    return saved;
  }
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

async function takenInDatabase(input: WaitlistInput) {
  const db = supabaseAdmin();
  const [emailRes, phoneRes] = await Promise.all([
    db.from("waitlist").select("id").eq("email", input.email).maybeSingle(),
    db.from("waitlist").select("id").eq("phone", input.phone).maybeSingle(),
  ]);
  const missing = [emailRes.error, phoneRes.error].find((error) => error && missingRelation(error));
  if (missing) {
    postgres = false;
    return null;
  }
  if (emailRes.error) throw new Error(emailRes.error.message);
  if (phoneRes.error) throw new Error(phoneRes.error.message);
  const errors: WaitlistFieldErrors = {};
  if (emailRes.data) errors.email = "This email is already on the waitlist.";
  if (phoneRes.data) errors.phone = "This phone number is already on the waitlist.";
  return errors;
}

export async function saveWaitlistLead(input: WaitlistInput): Promise<WaitlistLead> {
  try {
    if (postgres !== false) {
      const taken = await takenInDatabase(input);
      if (taken === null) return saveFallbackLead(input);
      if (Object.keys(taken).length) throw new WaitlistTakenError(taken);
      const { data, error } = await supabaseAdmin()
        .from("waitlist")
        .insert({
          full_name: input.fullName,
          email: input.email,
          phone: input.phone,
          sells_already: input.sellsAlready,
        })
        .select(LEAD_COLUMNS)
        .single();
      if (!error && data) {
        postgres = true;
        return asLead(data as Record<string, unknown>);
      }
      if (error && missingMessageColumn(error)) {
        const legacy = await supabaseAdmin()
          .from("waitlist")
          .insert({
            full_name: input.fullName,
            email: input.email,
            phone: input.phone,
            sells_already: input.sellsAlready,
          })
          .select(LEGACY_LEAD_COLUMNS)
          .single();
        if (!legacy.error && legacy.data) {
          postgres = true;
          return asLead(legacy.data as Record<string, unknown>);
        }
        if (legacy.error?.code === "23505") {
          const again = await takenInDatabase(input);
          throw new WaitlistTakenError(again && Object.keys(again).length ? again : { email: "This email is already on the waitlist." });
        }
        if (legacy.error) throw new Error(legacy.error.message);
      }
      if (error && missingRelation(error) && !missingMessageColumn(error)) postgres = false;
      else if (error?.code === "23505") {
        const again = await takenInDatabase(input);
        throw new WaitlistTakenError(again && Object.keys(again).length ? again : { email: "This email is already on the waitlist." });
      } else if (error) throw new Error(error.message);
    }
  } catch (error) {
    if (error instanceof WaitlistTakenError) throw error;
    if (postgres !== false) throw error instanceof Error ? error : new Error("Could not save waitlist details");
  }

  return saveFallbackLead(input);
}

export async function waitlistPublicCount() {
  const leads = await listWaitlistLeads();
  return WAITLIST_COUNT_BASE + leads.length;
}

async function selectLeads() {
  const db = supabaseAdmin();
  const full = await db.from("waitlist").select(LEAD_COLUMNS).order("created_at", { ascending: false });
  if (!full.error) return full;
  if (missingMessageColumn(full.error)) {
    return db.from("waitlist").select(LEGACY_LEAD_COLUMNS).order("created_at", { ascending: false });
  }
  return full;
}

function cleanIds(ids: string[]) {
  return [...new Set(ids.map((id) => String(id || "").trim()).filter(Boolean))];
}

async function deleteStorageLead(email: string) {
  const { error } = await supabaseAdmin().storage.from(STORAGE_BUCKET).remove([storagePath(email)]);
  if (error) throw new Error(error.message);
}

type MessageFlag = { message_sent: boolean; message_sent_at: string | null };

async function readFlags(): Promise<Record<string, MessageFlag>> {
  await ensureStorageBucket();
  const { data, error } = await supabaseAdmin().storage.from(STORAGE_BUCKET).download(STATUS_PATH);
  if (error || !data) return {};
  try {
    const parsed = JSON.parse(await data.text()) as Record<string, MessageFlag>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeFlags(flags: Record<string, MessageFlag>) {
  await ensureStorageBucket();
  const { error } = await supabaseAdmin()
    .storage.from(STORAGE_BUCKET)
    .upload(STATUS_PATH, JSON.stringify(flags), { upsert: true, contentType: "application/json" });
  if (error) throw new Error(error.message);
}

function withFlags(leads: WaitlistLead[], flags: Record<string, MessageFlag>) {
  return leads.map((lead) => {
    const flag = flags[lead.id];
    if (!flag) return lead;
    return {
      ...lead,
      message_sent: lead.message_sent || Boolean(flag.message_sent),
      message_sent_at: lead.message_sent_at || flag.message_sent_at || null,
    };
  });
}

export async function deleteWaitlistLeads(ids: string[]) {
  const unique = cleanIds(ids);
  if (!unique.length) return;
  const flags = await readFlags();
  let changed = false;
  for (const id of unique) {
    if (!flags[id]) continue;
    delete flags[id];
    changed = true;
  }
  if (changed) await writeFlags(flags);
  try {
    if (postgres !== false) {
      const { error } = await supabaseAdmin().from("waitlist").delete().in("id", unique);
      if (!error) {
        postgres = true;
        return;
      }
      if (missingRelation(error)) postgres = false;
      else throw new Error(error.message);
    }
  } catch (error) {
    if (postgres !== false) throw error instanceof Error ? error : new Error("Could not delete waitlist signup");
  }

  const leads = await listFallbackLeads();
  const removed = leads.filter((lead) => unique.includes(lead.id));
  if (allowFileFallback()) {
    await writeFileLeads(leads.filter((lead) => !unique.includes(lead.id)));
    return;
  }
  await Promise.all(removed.map((lead) => deleteStorageLead(lead.email)));
}

export async function markWaitlistMessageSent(ids: string[], sent: boolean) {
  const unique = cleanIds(ids);
  if (!unique.length) return;
  const messageSentAt = sent ? new Date().toISOString() : null;
  const flags = await readFlags();
  for (const id of unique) {
    if (sent) flags[id] = { message_sent: true, message_sent_at: messageSentAt };
    else delete flags[id];
  }
  await writeFlags(flags);

  if (postgres === false) {
    const leads = await listFallbackLeads();
    const next = leads.map((lead) =>
      unique.includes(lead.id) ? { ...lead, message_sent: sent, message_sent_at: messageSentAt } : lead,
    );
    if (allowFileFallback()) await writeFileLeads(next);
    else await Promise.all(next.filter((lead) => unique.includes(lead.id)).map((lead) => saveStorageLead(lead)));
    return;
  }

  const { error } = await supabaseAdmin()
    .from("waitlist")
    .update({ message_sent: sent, message_sent_at: messageSentAt })
    .in("id", unique);
  if (!error) {
    postgres = true;
    return;
  }
  if (missingMessageColumn(error) || missingRelation(error)) return;
  throw new Error(error.message);
}

export async function listWaitlistAdminLeads() {
  const [leads, flags] = await Promise.all([listWaitlistLeads(), readFlags()]);
  return withFlags(leads, flags);
}

export async function listWaitlistLeads(): Promise<WaitlistLead[]> {
  try {
    if (postgres !== false) {
      const { data, error } = await selectLeads();
      if (!error) {
        postgres = true;
        return (data ?? []).map((row) => asLead(row as Record<string, unknown>));
      }
      if (error && missingRelation(error) && !missingMessageColumn(error)) postgres = false;
      else if (error) throw new Error(error.message);
    }
  } catch (error) {
    if (postgres !== false) throw error instanceof Error ? error : new Error("Could not load waitlist");
  }

  return listFallbackLeads();
}
