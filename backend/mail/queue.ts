import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { isMissingRelation } from "@/lib/shop/shop";
import { platformFrom, sendSesEmail, sesConfigured, storeFromAddress } from "@/backend/mail/ses";

export type MailDraft = {
  shopId?: string | null;
  kind: string;
  dedupeKey: string;
  to: string;
  from: string;
  replyTo?: string | null;
  subject: string;
  html: string;
  text: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function mailDocument(title: string, paragraphs: string[]) {
  const body = paragraphs.map((line) => `<p>${escapeHtml(line)}</p>`).join("");
  const text = paragraphs.join("\n\n");
  const html = `<!DOCTYPE html><html><body style="font-family:Georgia,serif;color:#171c27;line-height:1.5"><h1 style="font-size:22px">${escapeHtml(title)}</h1>${body}</body></html>`;
  return { html, text };
}

export async function enqueueEmail(draft: MailDraft) {
  const to = draft.to.trim().toLowerCase();
  if (!to.includes("@")) return { queued: false as const };
  const db = supabaseAdmin();
  const { data: blocked } = await db.from("email_suppressions").select("email").eq("email", to).maybeSingle();
  if (blocked) return { queued: false as const, suppressed: true as const };
  const { error } = await db.from("email_messages").insert({
    shop_id: draft.shopId || null,
    kind: draft.kind,
    dedupe_key: draft.dedupeKey,
    to_email: to,
    from_email: draft.from,
    reply_to: draft.replyTo || null,
    subject: draft.subject,
    html: draft.html,
    text_body: draft.text,
    status: "queued",
  });
  if (error) {
    if (error.code === "23505" || isMissingRelation(error)) return { queued: false as const };
    throw new Error(error.message);
  }
  return { queued: true as const };
}

export async function enqueuePlatformEmail(input: { kind: string; dedupeKey: string; to: string; subject: string; paragraphs: string[] }) {
  const doc = mailDocument(input.subject, input.paragraphs);
  return enqueueEmail({
    kind: input.kind,
    dedupeKey: input.dedupeKey,
    to: input.to,
    from: platformFrom(),
    subject: input.subject,
    html: doc.html,
    text: doc.text,
  });
}

type ShopRow = { id: string; name: string; email: string; shop_domain: string };

async function loadShop(shopId: string) {
  const { data, error } = await supabaseAdmin()
    .from("shops")
    .select("id, name, email, shop_domain")
    .eq("id", shopId)
    .maybeSingle();
  if (error || !data) return null;
  return data as ShopRow;
}

export async function enqueueShopEmail(input: {
  shopId: string;
  kind: string;
  dedupeKey: string;
  to: string;
  subject: string;
  paragraphs: string[];
}) {
  const shop = await loadShop(input.shopId);
  if (!shop) return { queued: false as const };
  const doc = mailDocument(input.subject, [
    ...input.paragraphs,
    `This note is from ${shop.name}. Reply to this email if you want them to stop.`,
  ]);
  return enqueueEmail({
    shopId: shop.id,
    kind: input.kind,
    dedupeKey: input.dedupeKey,
    to: input.to,
    from: storeFromAddress(shop),
    replyTo: shop.email,
    subject: input.subject,
    html: doc.html,
    text: doc.text,
  });
}

export async function processEmailQueue(limit = 20) {
  if (!sesConfigured()) return { configured: false as const, sent: 0, failed: 0, suppressed: 0 };
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("email_messages")
    .select("id, to_email, from_email, reply_to, subject, html, text_body, kind")
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) {
    if (isMissingRelation(error)) return { configured: true as const, sent: 0, failed: 0, suppressed: 0 };
    throw new Error(error.message);
  }
  let sent = 0;
  let failed = 0;
  let suppressed = 0;
  for (const row of data ?? []) {
    const to = String(row.to_email || "").toLowerCase();
    const { data: blocked } = await db.from("email_suppressions").select("email").eq("email", to).maybeSingle();
    if (blocked) {
      suppressed += 1;
      await db.from("email_messages").update({ status: "suppressed", error: "Suppressed" }).eq("id", row.id);
      continue;
    }
    try {
      const messageId = await sendSesEmail({
        from: String(row.from_email),
        to,
        replyTo: row.reply_to ? String(row.reply_to) : null,
        subject: String(row.subject),
        html: String(row.html),
        text: String(row.text_body),
        kind: String(row.kind || "mail"),
      });
      sent += 1;
      await db
        .from("email_messages")
        .update({ status: "sent", ses_message_id: messageId, sent_at: new Date().toISOString(), error: null })
        .eq("id", row.id);
    } catch (error) {
      failed += 1;
      const message = error instanceof Error ? error.message : "Could not send";
      await db.from("email_messages").update({ status: "failed", error: message.slice(0, 500) }).eq("id", row.id);
    }
  }
  return { configured: true as const, sent, failed, suppressed };
}

export async function suppressEmail(email: string, reason: string) {
  const to = email.trim().toLowerCase();
  if (!to.includes("@")) return;
  await supabaseAdmin().from("email_suppressions").upsert({ email: to, reason }, { onConflict: "email" });
}
