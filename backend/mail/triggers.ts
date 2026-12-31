import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { isMissingRelation } from "@/lib/shop/shop";
import { enqueueShopEmail, processEmailQueue } from "@/backend/mail/queue";

const DEFAULTS: Record<string, { subject: string; paragraphs: (shop: string) => string[] }> = {
  subscriber_joined: {
    subject: "You are on the list",
    paragraphs: (shop) => [`Thanks for joining ${shop}.`, "New drops and notes will come to this inbox."],
  },
  order_paid: {
    subject: "We received your order",
    paragraphs: (shop) => [`${shop} received your payment.`, "We will follow up from this address if anything else is needed."],
  },
  abandoned_checkout: {
    subject: "You left something in the cart",
    paragraphs: (shop) => [`Your checkout at ${shop} is still open.`, "Go back to the shop when you are ready to finish."],
  },
};

type AutomationRow = { id: string; trigger: string | null; definition: { subject?: string; body?: string } | null };

export async function runShopAutomations(input: { shopId: string; trigger: string; to: string; dedupeKey: string }) {
  const db = supabaseAdmin();
  const { data: shop } = await db.from("shops").select("name").eq("id", input.shopId).maybeSingle();
  const shopName = String(shop?.name || "the shop");
  const { data, error } = await db
    .from("automations")
    .select("id, trigger, definition")
    .eq("shop_id", input.shopId)
    .eq("enabled", true)
    .eq("trigger", input.trigger);
  if (error) {
    if (isMissingRelation(error)) return;
    return;
  }
  const rows = (data ?? []) as AutomationRow[];
  const fallback = DEFAULTS[input.trigger];
  const jobs =
    rows.length || input.trigger === "abandoned_checkout" || !fallback
      ? rows
      : [{ id: "default", trigger: input.trigger, definition: null } as AutomationRow];
  for (const row of jobs) {
    const customSubject = String(row.definition?.subject || "").trim();
    const customBody = String(row.definition?.body || "").trim();
    const subject = customSubject || fallback?.subject || "A note from the shop";
    const paragraphs = customBody ? customBody.split(/\n+/).filter(Boolean) : fallback?.paragraphs(shopName) || [shopName];
    await enqueueShopEmail({
      shopId: input.shopId,
      kind: `automation:${input.trigger}`,
      dedupeKey: `${input.dedupeKey}:${row.id}`,
      to: input.to,
      subject,
      paragraphs,
    });
  }
}

export async function queueCampaign(shopId: string, input: { name: string; subject: string; body: string }) {
  const db = supabaseAdmin();
  const { data: campaign, error } = await db
    .from("marketing_campaigns")
    .insert({
      shop_id: shopId,
      name: input.name,
      channel: "Email",
      status: "active",
    })
    .select("id")
    .single();
  if (error || !campaign) throw new Error(error?.message || "Could not save the campaign");
  const { data: people, error: peopleError } = await db
    .from("customers")
    .select("email")
    .eq("shop_id", shopId)
    .eq("accepts_marketing", true)
    .limit(1000);
  if (peopleError) throw new Error(peopleError.message);
  const paragraphs = input.body.split(/\n+/).filter(Boolean);
  let queued = 0;
  for (const person of people ?? []) {
    const email = String(person.email || "").trim();
    if (!email) continue;
    const result = await enqueueShopEmail({
      shopId,
      kind: "campaign",
      dedupeKey: `campaign:${campaign.id}:${email.toLowerCase()}`,
      to: email,
      subject: input.subject,
      paragraphs,
    });
    if (result.queued) queued += 1;
  }
  await processEmailQueue(20);
  return { campaignId: String(campaign.id), queued };
}

export async function queueAbandonedCheckouts() {
  const db = supabaseAdmin();
  const newest = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const oldest = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await db
    .from("checkouts")
    .select("id, shop_id, email")
    .eq("status", "open")
    .lt("updated_at", newest)
    .gt("updated_at", oldest)
    .limit(30);
  if (error || !data) return;
  for (const checkout of data) {
    const email = String(checkout.email || "").trim();
    if (!email || !checkout.shop_id) continue;
    await runShopAutomations({
      shopId: String(checkout.shop_id),
      trigger: "abandoned_checkout",
      to: email,
      dedupeKey: `checkout:${checkout.id}`,
    });
  }
}
