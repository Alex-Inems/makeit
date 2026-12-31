import "server-only";

import { supabaseAdmin } from "@/backend/supabase/admin";
import { isMissingRelation } from "@/backend/shop/shop";

type CampaignMessage = {
  status?: string | null;
  subject?: string | null;
  to_email?: string | null;
  open_count?: number | null;
  click_count?: number | null;
  delivered_at?: string | null;
};

function idOk(id: string) {
  return /^[0-9a-f-]{36}$/i.test(id);
}

async function bump(id: string, field: "open_count" | "click_count") {
  if (!idOk(id)) return;
  const db = supabaseAdmin();
  const { data, error } = await db.from("email_messages").select("id, open_count, click_count, opened_at").eq("id", id).maybeSingle();
  if (error || !data) return;
  const row = data as { open_count?: number; click_count?: number; opened_at?: string | null };
  const patch: Record<string, string | number> = { [field]: Number(row[field] || 0) + 1 };
  if (!row.opened_at) patch.opened_at = new Date().toISOString();
  await db.from("email_messages").update(patch).eq("id", id);
}

export async function markOpened(id: string) {
  await bump(id, "open_count");
}

export async function markClicked(id: string) {
  await bump(id, "click_count");
}

export async function markClickedBySes(sesMessageId: string, link: string) {
  if (link.includes("/api/mail/click")) return;
  const id = sesMessageId.trim();
  if (!id) return;
  const { data } = await supabaseAdmin().from("email_messages").select("id").eq("ses_message_id", id).maybeSingle();
  if (data?.id) await markClicked(String(data.id));
}

export async function markDelivered(sesMessageId: string) {
  const id = sesMessageId.trim();
  if (!id) return;
  await supabaseAdmin()
    .from("email_messages")
    .update({ delivered_at: new Date().toISOString() })
    .eq("ses_message_id", id)
    .is("delivered_at", null);
}

export async function campaignMailStats(shopId: string, campaignId: string) {
  const db = supabaseAdmin();
  const campaign = await db.from("marketing_campaigns").select("id, name, status, channel").eq("id", campaignId).eq("shop_id", shopId).maybeSingle();
  if (campaign.error) throw new Error(campaign.error.message);
  if (!campaign.data) return null;
  const full = await db
    .from("email_messages")
    .select("status, subject, to_email, open_count, click_count, delivered_at")
    .eq("shop_id", shopId)
    .like("dedupe_key", `campaign:${campaignId}:%`);
  let rows = (full.data ?? []) as CampaignMessage[];
  if (full.error && isMissingRelation(full.error)) {
    const plain = await db.from("email_messages").select("status, subject, to_email").eq("shop_id", shopId).like("dedupe_key", `campaign:${campaignId}:%`);
    if (plain.error) throw new Error(plain.error.message);
    rows = (plain.data ?? []) as CampaignMessage[];
  } else if (full.error) {
    throw new Error(full.error.message);
  }
  const sentRows = rows.filter((row) => row.status === "sent");
  return {
    id: campaign.data.id,
    name: campaign.data.name,
    status: campaign.data.status,
    channel: campaign.data.channel,
    subject: rows[0]?.subject || "",
    sent: sentRows.length,
    delivered: rows.filter((row) => row.delivered_at || row.status === "sent").length,
    read: rows.filter((row) => Number(row.open_count || 0) > 0).length,
    clicks: rows.reduce((sum, row) => sum + Number(row.click_count || 0), 0),
    failed: rows.filter((row) => row.status === "failed").length,
    recipients: sentRows.map((row) => String(row.to_email || "")).filter(Boolean),
  };
}

export async function shopMailStats(shopId: string) {
  const db = supabaseAdmin();
  const full = await db.from("email_messages").select("status, open_count, click_count, delivered_at").eq("shop_id", shopId);
  if (full.error) {
    if (!isMissingRelation(full.error)) throw new Error(full.error.message);
    const plain = await db.from("email_messages").select("status").eq("shop_id", shopId);
    if (plain.error) {
      if (isMissingRelation(plain.error)) return { sent: 0, delivered: 0, read: 0, clicks: 0 };
      throw new Error(plain.error.message);
    }
    const sent = (plain.data ?? []).filter((row) => row.status === "sent").length;
    return { sent, delivered: sent, read: 0, clicks: 0 };
  }
  const rows = full.data ?? [];
  const sent = rows.filter((row) => row.status === "sent").length;
  return {
    sent,
    delivered: rows.filter((row) => row.delivered_at || row.status === "sent").length,
    read: rows.filter((row) => Number(row.open_count || 0) > 0).length,
    clicks: rows.reduce((sum, row) => sum + Number(row.click_count || 0), 0),
  };
}
