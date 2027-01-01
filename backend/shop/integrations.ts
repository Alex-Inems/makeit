import { createHmac, randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendMetaEvents, metaPurchasePayload, trackMetaPurchase } from "@/backend/shop/meta-capi";
import { platformFrom, sendSesEmail, sesConfigured } from "@/backend/mail/ses";

type Bag = Record<string, Record<string, unknown>>;

export type PaidNotice = {
  shopId: string;
  orderId: string;
  email?: string | null;
  phone?: string | null;
  totalKobo?: number | null;
  currency?: string | null;
  sourceUrl?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
};

function text(row: Record<string, unknown> | undefined, key: string) {
  return String(row?.[key] || "").trim();
}

function on(row: Record<string, unknown> | undefined) {
  return Boolean(row && row.enabled !== false);
}

async function postJson(url: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  return res;
}

async function signedWebhook(row: Record<string, unknown> | undefined, payload: unknown) {
  const url = text(row, "url");
  if (!on(row) || !/^https:\/\//i.test(url)) return;
  const raw = JSON.stringify(payload);
  const secret = text(row, "secret");
  const signature = secret ? createHmac("sha256", secret).update(raw).digest("hex") : "";
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(signature ? { "X-Yangaa-Signature": `sha256=${signature}` } : {}) },
    body: raw,
    signal: AbortSignal.timeout(8000),
  });
}

async function mailchimp(row: Record<string, unknown> | undefined, email: string) {
  const key = text(row, "api_key");
  const list = text(row, "list_id");
  const dc = key.split("-").pop();
  if (!on(row) || !key || !list || !dc) return;
  const auth = Buffer.from(`yangaa:${key}`).toString("base64");
  await postJson(`https://${dc}.api.mailchimp.com/3.0/lists/${encodeURIComponent(list)}/members`, { email_address: email, status: "subscribed" }, { Authorization: `Basic ${auth}` });
}

async function kit(row: Record<string, unknown> | undefined, email: string) {
  const key = text(row, "api_key");
  const form = text(row, "form_id");
  if (!on(row) || !key || !form) return;
  await postJson(`https://api.convertkit.com/v3/forms/${encodeURIComponent(form)}/subscribe`, { api_key: key, email });
}

async function mailerlite(row: Record<string, unknown> | undefined, email: string) {
  const key = text(row, "api_key");
  const group = text(row, "group_id");
  if (!on(row) || !key) return;
  await postJson("https://connect.mailerlite.com/api/subscribers", { email, ...(group ? { groups: [group] } : {}) }, { Authorization: `Bearer ${key}` });
}

async function flodesk(row: Record<string, unknown> | undefined, email: string) {
  const key = text(row, "api_key");
  const segment = text(row, "segment_id");
  if (!on(row) || !key) return;
  const auth = Buffer.from(`${key}:`).toString("base64");
  await postJson("https://api.flodesk.com/v1/subscribers", { email, ...(segment ? { segment_ids: [segment] } : {}) }, { Authorization: `Basic ${auth}` });
}

async function sendpulse(row: Record<string, unknown> | undefined, email: string) {
  const id = text(row, "client_id");
  const secret = text(row, "client_secret");
  const list = text(row, "list_id");
  if (!on(row) || !id || !secret || !list) return;
  const tokenRes = await postJson("https://api.sendpulse.com/oauth/access_token", { grant_type: "client_credentials", client_id: id, client_secret: secret });
  const token = String(((await tokenRes.json().catch(() => ({}))) as { access_token?: string }).access_token || "");
  if (!token) return;
  await postJson(`https://api.sendpulse.com/addressbooks/${encodeURIComponent(list)}/emails`, { emails: [email] }, { Authorization: `Bearer ${token}` });
}

async function kartra(row: Record<string, unknown> | undefined, email: string) {
  const key = text(row, "api_key");
  const password = text(row, "api_password");
  const list = text(row, "list_name");
  if (!on(row) || !key || !password || !list) return;
  const body = new URLSearchParams({
    api_key: key,
    api_password: password,
    "actions[0][cmd]": "subscribe_lead_to_list",
    "lead[email]": email,
    list_name: list,
  });
  await fetch("https://app.kartra.com/api", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, signal: AbortSignal.timeout(8000) });
}

async function thinkific(row: Record<string, unknown> | undefined, email: string) {
  const key = text(row, "api_key");
  const subdomain = text(row, "subdomain");
  const course = text(row, "course_id");
  if (!on(row) || !key || !subdomain || !course) return;
  const headers = { "X-Auth-API-Key": key, "X-Auth-Subdomain": subdomain, "Content-Type": "application/json" };
  const created = await fetch("https://api.thinkific.com/api/public/v1/users", {
    method: "POST",
    headers,
    body: JSON.stringify({ email, first_name: email.split("@")[0] || "Buyer" }),
    signal: AbortSignal.timeout(8000),
  });
  const user = (await created.json().catch(() => ({}))) as { id?: number };
  if (!user.id) return;
  await fetch("https://api.thinkific.com/api/public/v1/enrollments", {
    method: "POST",
    headers,
    body: JSON.stringify({ course_id: Number(course), user_id: user.id, activated_at: new Date().toISOString() }),
    signal: AbortSignal.timeout(8000),
  });
}

async function telegram(row: Record<string, unknown> | undefined, notice: PaidNotice) {
  const token = text(row, "bot_token");
  const chat = text(row, "chat_id");
  if (!on(row) || !token || !chat) return;
  const amount = (Math.max(0, Number(notice.totalKobo || 0)) / 100).toFixed(2);
  await postJson(`https://api.telegram.org/bot${token}/sendMessage`, {
    chat_id: chat,
    text: `New paid order ${notice.orderId}. ${notice.currency || "NGN"} ${amount}.`,
  });
}

async function calendarMail(row: Record<string, unknown> | undefined, notice: PaidNotice) {
  const email = text(row, "email");
  if (!on(row) || !email || !sesConfigured()) return;
  const amount = (Math.max(0, Number(notice.totalKobo || 0)) / 100).toFixed(2);
  await sendSesEmail({
    from: platformFrom(),
    to: email,
    subject: `New booking ${notice.orderId}`,
    text: `A buyer paid ${notice.currency || "NGN"} ${amount}. Order ${notice.orderId}. Buyer: ${notice.email || "not given"}.`,
    html: `<p>A buyer paid ${notice.currency || "NGN"} ${amount}.</p><p>Order ${notice.orderId}.</p>`,
    kind: "booking",
  });
}

export async function runPaidIntegrations(notice: PaidNotice) {
  const { data } = await supabaseAdmin().from("shop_settings").select("brand").eq("shop_id", notice.shopId).maybeSingle();
  const brand = data?.brand && typeof data.brand === "object" ? (data.brand as { integrations?: Bag }) : {};
  const all = brand.integrations || {};
  const payload = {
    event: "order.paid",
    order_id: notice.orderId,
    email: notice.email || "",
    currency: notice.currency || "NGN",
    total: Math.max(0, Number(notice.totalKobo || 0)) / 100,
  };
  const email = String(notice.email || "").trim().toLowerCase();
  await Promise.allSettled([
    trackMetaPurchase(notice),
    signedWebhook(all.webhooks, payload),
    signedWebhook(all.zapier, payload),
    email ? mailchimp(all.mailchimp, email) : Promise.resolve(),
    email ? kit(all.convertkit, email) : Promise.resolve(),
    email ? mailerlite(all.mailerlite, email) : Promise.resolve(),
    email ? flodesk(all.flodesk, email) : Promise.resolve(),
    email ? sendpulse(all.sendpulse, email) : Promise.resolve(),
    email ? kartra(all.kartra, email) : Promise.resolve(),
    email ? thinkific(all.thinkific, email) : Promise.resolve(),
    telegram(all.telegram, notice),
    calendarMail(all["bookings-calendar"], notice),
  ]);
}

export function newApiKey() {
  return `yangaa_${randomBytes(24).toString("hex")}`;
}

export async function testIntegration(slug: string, row: Record<string, unknown> | undefined) {
  if (slug === "facebook-pixel") {
    const pixel = text(row, "pixel_id");
    const token = text(row, "capi_token");
    if (!/^\d{5,20}$/.test(pixel)) return { ok: false, message: "Enter the Pixel ID. It is the long number from Meta." };
    if (!token) return { ok: true, message: "Pixel ID saved. The store records page views. Add the conversions token to send purchases." };
    const testCode = text(row, "test_event_code");
    if (!testCode) return { ok: true, message: "Token saved. Add the test event code from Meta’s Test events tab, then press Test, to see a sample purchase there." };
    const result = await sendMetaEvents(
      pixel,
      token,
      metaPurchasePayload({
        orderId: `test-${Date.now()}`,
        email: "buyer@example.com",
        totalKobo: 100,
        currency: "NGN",
        sourceUrl: "https://yangaa.store",
        userAgent: "YangaaIntegrationTest",
        testEventCode: testCode,
      }),
    );
    if (result.ok) return { ok: true, message: "Meta accepted the test purchase. Open Events Manager, then Test events, to see it." };
    return { ok: false, message: result.message || "Meta did not accept the token." };
  }
  if (slug === "tiktok-pixel") {
    const pixel = text(row, "pixel_id");
    if (!/^[A-Za-z0-9]{8,32}$/.test(pixel)) return { ok: false, message: "Enter the TikTok Pixel ID from TikTok Ads Manager." };
    return { ok: true, message: "TikTok Pixel saved. The store records page views and purchases in the browser." };
  }
  if (slug === "google-tag-manager") {
    const id = text(row, "container_id").toUpperCase();
    if (!/^GTM-[A-Z0-9]+$/.test(id)) return { ok: false, message: "Enter a container ID like GTM-XXXX." };
    return { ok: true, message: "Google Tag Manager saved. The container loads on the store, and purchases are pushed as a purchase event." };
  }
  if (slug === "webhooks" || slug === "zapier") {
    const url = text(row, "url");
    if (!/^https:\/\//i.test(url)) return { ok: false, message: "Enter an https address that should receive sales." };
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "ping", source: "yangaa" }),
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!res) return { ok: false, message: "That address did not answer." };
    return { ok: res.ok, message: res.ok ? "The address accepted a test ping." : `The address answered ${res.status}.` };
  }
  if (slug === "mailchimp") {
    const key = text(row, "api_key");
    const dc = key.split("-").pop();
    if (!key || !dc || dc === key) return { ok: false, message: "Paste the Mailchimp API key. It ends with a dash and a data centre, like us21." };
    const res = await fetch(`https://${dc}.api.mailchimp.com/3.0/ping`, { headers: { Authorization: `Basic ${Buffer.from(`yangaa:${key}`).toString("base64")}` }, signal: AbortSignal.timeout(8000) });
    return { ok: res.ok, message: res.ok ? "Mailchimp accepted the key. Buyers are added to the audience." : "Mailchimp did not accept that key." };
  }
  if (slug === "telegram") {
    const token = text(row, "bot_token");
    if (!token) return { ok: false, message: "Paste the bot token from BotFather." };
    const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, { signal: AbortSignal.timeout(8000) });
    return { ok: res.ok, message: res.ok ? "Telegram bot connected. Paid orders are sent to that chat." : "Telegram did not accept that bot token." };
  }
  if (slug === "api-key" || slug === "ai-assistants") {
    return { ok: Boolean(text(row, "key")), message: text(row, "key") ? "This store has an API key." : "Generate a key first." };
  }
  return { ok: on(row), message: on(row) ? "Saved. This connection runs when an order is paid." : "Connect this app to turn it on." };
}
