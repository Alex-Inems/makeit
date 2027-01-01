"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

const COPY: Record<string, { title: string; body: string }> = {
  "api-key": {
    title: "Third Party API Key",
    body: "This key lets other apps read this store’s name and how many products are live. Send it as Authorization: Bearer, to /api/open/store.",
  },
  zapier: { title: "Zapier", body: "Paste a Zapier Catch Hook address. Every paid order is sent there." },
  webhooks: { title: "Custom Webhooks", body: "Paste an https address. Every paid order is sent there. If you add a secret, the request includes an X-Yangaa-Signature header." },
  "ai-assistants": { title: "AI Assistants", body: "Claude, ChatGPT, and other tools can read this store with the API key on the API key page." },
  "facebook-pixel": { title: "Facebook Pixel", body: "Page views run in the browser. Purchases are sent from the browser and from the server with the same order number, so Meta counts one sale." },
  "google-tag-manager": { title: "Google Tag Manager", body: "The container loads on the store. A purchase is pushed when an order is paid." },
  "tiktok-pixel": { title: "TikTok Pixel", body: "Page views and purchases are sent to TikTok from the store." },
  convertkit: { title: "Kit", body: "When an order is paid, the buyer’s email is added to this Kit form." },
  sendpulse: { title: "SendPulse", body: "When an order is paid, the buyer’s email is added to this address book." },
  mailerlite: { title: "MailerLite", body: "When an order is paid, the buyer’s email is added to MailerLite." },
  kartra: { title: "Kartra", body: "When an order is paid, the buyer’s email is added to this list." },
  thinkific: { title: "Thinkific", body: "When an order is paid, the buyer is created in Thinkific and enrolled in the course id you enter." },
  mailchimp: { title: "Mailchimp", body: "When an order is paid, the buyer’s email is added to this audience." },
  "bookings-calendar": { title: "Bookings Calendar", body: "When an order is paid, this email address receives the booking details." },
  telegram: { title: "Telegram", body: "When an order is paid, this chat receives a short message." },
  flodesk: { title: "Flodesk", body: "When an order is paid, the buyer’s email is added to this segment." },
};

type Field = { key: string; label: string; secret?: boolean; placeholder?: string };

const FORMS: Record<string, Field[]> = {
  "facebook-pixel": [
    { key: "pixel_id", label: "Pixel ID", placeholder: "The long number from Events Manager" },
    { key: "capi_token", label: "Conversions API token", secret: true, placeholder: "From Events Manager, then Settings" },
    { key: "test_event_code", label: "Test event code", placeholder: "Optional. From the Test events tab" },
  ],
  "tiktok-pixel": [{ key: "pixel_id", label: "Pixel ID", placeholder: "From TikTok Ads Manager" }],
  "google-tag-manager": [{ key: "container_id", label: "Container ID", placeholder: "GTM-XXXX" }],
  webhooks: [
    { key: "url", label: "Webhook address", placeholder: "https://" },
    { key: "secret", label: "Signing secret", secret: true, placeholder: "Optional" },
  ],
  zapier: [{ key: "url", label: "Catch Hook address", placeholder: "https://hooks.zapier.com/..." }],
  mailchimp: [
    { key: "api_key", label: "API key", secret: true },
    { key: "list_id", label: "Audience ID" },
  ],
  convertkit: [
    { key: "api_key", label: "API key", secret: true },
    { key: "form_id", label: "Form ID" },
  ],
  mailerlite: [
    { key: "api_key", label: "API token", secret: true },
    { key: "group_id", label: "Group ID", placeholder: "Optional" },
  ],
  sendpulse: [
    { key: "client_id", label: "Client ID" },
    { key: "client_secret", label: "Client secret", secret: true },
    { key: "list_id", label: "Address book ID" },
  ],
  flodesk: [
    { key: "api_key", label: "API key", secret: true },
    { key: "segment_id", label: "Segment ID", placeholder: "Optional" },
  ],
  kartra: [
    { key: "api_key", label: "API key", secret: true },
    { key: "api_password", label: "API password", secret: true },
    { key: "list_name", label: "List name" },
  ],
  thinkific: [
    { key: "subdomain", label: "Site subdomain" },
    { key: "api_key", label: "API key", secret: true },
    { key: "course_id", label: "Course ID" },
  ],
  telegram: [
    { key: "bot_token", label: "Bot token", secret: true },
    { key: "chat_id", label: "Chat ID" },
  ],
  "bookings-calendar": [{ key: "email", label: "Email that should get bookings" }],
};

function storageKey(slug: string) {
  return slug === "facebook-pixel" ? "meta" : slug;
}

function makeKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return `yangaa_${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  const app = COPY[slug] || { title: "Integration", body: "Connect this tool to your store." };
  const fields = FORMS[slug] || [];
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [apiKey, setApiKey] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => {
        const integrations = (json.settings?.brand?.integrations || {}) as Record<string, Record<string, unknown>>;
        const current = integrations[storageKey(slug)] || {};
        setEnabled(current.enabled !== false && Object.keys(current).length > 0);
        if (slug === "api-key") setApiKey(String(current.key || ""));
        const next: Record<string, string> = {};
        const flags: Record<string, boolean> = {};
        for (const field of FORMS[slug] || []) {
          next[field.key] = field.secret ? "" : String(current[field.key] || "");
          flags[field.key] = Boolean(current[`${field.key}_saved`] || current[field.key]);
        }
        setValues(next);
        setSaved(flags);
      })
      .catch(() => undefined);
  }, [slug]);

  async function save(patch: Record<string, unknown>, success: string) {
    setBusy(true);
    setNote("");
    const res = await fetch("/api/shop/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { brand: { integrations: { [storageKey(slug)]: patch } } } }),
    });
    setBusy(false);
    if (!res.ok) {
      setNote("Could not save this connection.");
      return false;
    }
    setNote(success);
    return true;
  }

  async function connect() {
    if (slug === "facebook-pixel" && !/^\d{5,20}$/.test(String(values.pixel_id || "").trim())) {
      setNote("Enter the Pixel ID. It is the long number from Meta.");
      return;
    }
    if (slug === "google-tag-manager" && !/^GTM-[A-Z0-9]+$/i.test(String(values.container_id || "").trim())) {
      setNote("Enter a container ID like GTM-XXXX.");
      return;
    }
    const ok = await save({ enabled: true, ...values }, "Saved");
    if (ok) setEnabled(true);
  }

  async function test() {
    setBusy(true);
    setNote("");
    const res = await fetch("/api/shop/integrations/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    setNote(String(json.message || "Could not test this connection."));
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-[13px] text-[#667085]">
        <Link href="/dashboard/settings/apps">Integrations</Link> / {app.title}
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-[#1d2433]">{app.title}</h1>
      <p className="mt-2 text-[15px] text-[#667085]">{app.body}</p>
      {slug === "api-key" || slug === "ai-assistants" ? (
        <div className="mt-6 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <p className="text-[15px] font-medium">API key</p>
          <p className="mt-2 break-all rounded-xl bg-[#faf8fb] px-3 py-2 text-[14px]">{apiKey || "No key yet"}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="h-11 rounded-[4px] border border-[#ece7f2] px-4 text-[15px]"
              onClick={() => {
                if (!apiKey) return;
                void navigator.clipboard.writeText(apiKey).then(() => setNote("Key copied"));
              }}
            >
              Copy key
            </button>
            <button
              type="button"
              disabled={busy}
              className="h-11 rounded-[4px] bg-[#14356e] px-4 text-[15px] font-semibold text-white disabled:opacity-70"
              onClick={() => {
                const key = makeKey();
                setApiKey(key);
                void save({ enabled: true, key }, "A new key is ready. The old one no longer works.");
              }}
            >
              {apiKey ? "Generate a new key" : "Generate key"}
            </button>
          </div>
          {note ? <p className="mt-3 text-[15px] text-[#1d2433]">{note}</p> : null}
        </div>
      ) : (
        <div className="mt-6 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
          {fields.map((field) => (
            <label key={field.key} className="block text-[15px] font-medium">
              {field.label}
              <input
                className="mt-1 h-11 w-full rounded-[4px] border border-[#ece7f2] px-3"
                type={field.secret ? "password" : "text"}
                value={values[field.key] || ""}
                placeholder={saved[field.key] && field.secret ? "Already saved. Leave blank to keep it." : field.placeholder || ""}
                onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
              />
            </label>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} className="h-11 rounded-[4px] bg-[#14356e] px-5 text-[15px] font-semibold text-white disabled:opacity-70" onClick={() => void connect()}>
              {busy ? "Saving…" : enabled ? "Update connection" : "Connect"}
            </button>
            <button type="button" disabled={busy} className="h-11 rounded-[4px] border border-[#ece7f2] px-5 text-[15px]" onClick={() => void test()}>
              Test
            </button>
            {enabled ? (
              <button
                type="button"
                disabled={busy}
                className="h-11 rounded-[4px] px-4 text-[15px] text-[#667085]"
                onClick={() => {
                  void save({ enabled: false }, "Disconnected");
                  setEnabled(false);
                }}
              >
                Disconnect
              </button>
            ) : null}
          </div>
          {note ? <p className="text-[15px] text-[#1d2433]">{note}</p> : null}
        </div>
      )}
    </div>
  );
}
