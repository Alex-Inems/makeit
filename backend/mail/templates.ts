import "server-only";

import { supabaseAdmin } from "@/backend/supabase/admin";
import { isMissingRelation } from "@/backend/shop/shop";

export type PlatformTemplate = {
  id: string;
  name: string;
  hint: string;
  subject: string;
  body: string;
};

export const PLATFORM_MAIL: PlatformTemplate[] = [
  {
    id: "waitlist",
    name: "Waitlist welcome",
    hint: "Sent when someone joins the Yangaa waitlist. {{name}} is their name.",
    subject: "You are on the Yangaa waitlist",
    body: "Thanks {{name}}. You are on the list.\n\nYangaa is a website for digital products, physical products, and bookings, with a free subdomain.\n\nWe will email you when premium access opens.",
  },
  {
    id: "subscriber_joined",
    name: "New subscriber",
    hint: "Used when a shop has not written its own welcome. {{shop}} is the shop name.",
    subject: "You are on the list",
    body: "Thanks for joining {{shop}}.\n\nNew drops and notes will come to this inbox.",
  },
  {
    id: "order_paid",
    name: "After purchase",
    hint: "Used when a shop has not written its own receipt note. {{shop}} is the shop name.",
    subject: "We received your order",
    body: "{{shop}} received your payment.\n\nWe will follow up from this address if anything else is needed.",
  },
  {
    id: "abandoned_checkout",
    name: "Abandoned checkout",
    hint: "Used when a shop turns on a checkout reminder and leaves the message blank. {{shop}} is the shop name.",
    subject: "You left something in the cart",
    body: "Your checkout at {{shop}} is still open.\n\nGo back to the shop when you are ready to finish.",
  },
];

const BY_ID = Object.fromEntries(PLATFORM_MAIL.map((item) => [item.id, item]));

export function fillMail(value: string, vars: Record<string, string>) {
  return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) => vars[key] ?? match);
}

export async function listPlatformMail() {
  const { data, error } = await supabaseAdmin().from("platform_mail_templates").select("id, subject, body");
  const saved = new Map<string, { subject: string; body: string }>();
  if (!error) {
    for (const row of data ?? []) saved.set(String(row.id), { subject: String(row.subject || ""), body: String(row.body || "") });
  }
  return {
    ready: !error,
    templates: PLATFORM_MAIL.map((item) => {
      const custom = saved.get(item.id);
      return { ...item, subject: custom?.subject || item.subject, body: custom?.body || item.body, custom: Boolean(custom) };
    }),
  };
}

export async function savePlatformMail(id: string, subject: string, body: string) {
  if (!BY_ID[id]) throw new Error("Unknown email");
  const { error } = await supabaseAdmin().from("platform_mail_templates").upsert({
    id,
    subject,
    body,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    if (isMissingRelation(error)) throw new Error("Run database/migrations/0023_platform_mail_templates.sql in the Supabase SQL editor.");
    throw new Error(error.message);
  }
}

export async function renderPlatformMail(id: string, vars: Record<string, string>) {
  const base = BY_ID[id] || PLATFORM_MAIL[0];
  let subject = base.subject;
  let body = base.body;
  const { data, error } = await supabaseAdmin().from("platform_mail_templates").select("subject, body").eq("id", id).maybeSingle();
  if (!error && data) {
    subject = String(data.subject || subject);
    body = String(data.body || body);
  }
  const paragraphs = fillMail(body, vars).split(/\n+/).map((line) => line.trim()).filter(Boolean);
  return { subject: fillMail(subject, vars), paragraphs };
}
