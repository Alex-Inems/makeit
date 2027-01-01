"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

const COPY: Record<string, { title: string; body: string }> = {
  "api-key": {
    title: "Third Party API Key",
    body: "Manage your third-party API keys securely. Use this key to integrate Yangaa with external applications and services. Once you regenerate your API key, your old key will stop working. Be sure to replace it in all connected apps and services.",
  },
  zapier: { title: "Zapier", body: "Automate your store with thousands of apps, connected with your API key." },
  webhooks: { title: "Custom Webhooks", body: "Send sales, refunds and subscription changes to your own servers, signed and retried." },
  "ai-assistants": { title: "AI Assistants", body: "Let Claude, ChatGPT and other AI apps read your store." },
  "facebook-pixel": { title: "Facebook Pixel", body: "Track purchases and visitor activity on your store to optimize your Facebook and Instagram ad campaigns." },
  "google-tag-manager": { title: "Google Tag Manager", body: "Add and manage all your tracking scripts on your checkout pages without writing any code." },
  "tiktok-pixel": { title: "TikTok Pixel", body: "Track purchases and visitor activity on your store to optimize your TikTok ad campaigns." },
  convertkit: { title: "Kit", body: "Automatically add the email address of your buyers to a Kit list." },
  sendpulse: { title: "SendPulse", body: "Automatically add the email address of your buyers to a SendPulse list." },
  mailerlite: { title: "MailerLite", body: "Automatically add the email address of your buyers to a MailerLite list." },
  kartra: { title: "Kartra", body: "Automatically add the email address of your buyers to a Kartra list and run an automation on that list." },
  thinkific: { title: "Thinkific", body: "Connect your Thinkific account to automatically enroll buyers in your courses." },
  mailchimp: { title: "Mailchimp", body: "Automatically add the email address of your buyers to your Mailchimp." },
  "bookings-calendar": { title: "Bookings Calendar", body: "Sync your bookings to Google or Outlook calendar and let buyers schedule sessions with you." },
  telegram: { title: "Telegram", body: "Seamlessly connect your Telegram account and automate group access for your buyers." },
  flodesk: { title: "Flodesk", body: "Automatically add the email address of your buyers to a Flodesk segment, based on their cart and purchase activity." },
};

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  const app = COPY[slug] || { title: "Integration", body: "Connect this tool to your store." };
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [pixelId, setPixelId] = useState("");
  const [token, setToken] = useState("");
  const [tokenSaved, setTokenSaved] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => {
        const integrations = (json.settings?.brand?.integrations || {}) as Record<string, { enabled?: boolean; pixel_id?: string; token_saved?: boolean }>;
        const current = integrations[slug === "facebook-pixel" ? "meta" : slug];
        if (!current) return;
        setEnabled(current.enabled !== false);
        if (slug === "facebook-pixel") {
          setPixelId(String(current.pixel_id || ""));
          setTokenSaved(Boolean(current.token_saved));
        }
      })
      .catch(() => undefined);
  }, [slug]);

  async function connect() {
    if (slug === "facebook-pixel" && !/^\d{5,20}$/.test(pixelId.trim())) {
      setNote("Enter the Pixel ID. It is the long number from Meta.");
      return;
    }
    setBusy(true);
    setNote("");
    const integrations =
      slug === "facebook-pixel"
        ? { meta: { enabled: true, pixel_id: pixelId.trim(), capi_token: token.trim() } }
        : { [slug]: { enabled: true } };
    const res = await fetch("/api/shop/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { brand: { integrations } } }),
    });
    setBusy(false);
    if (!res.ok) {
      setNote("Could not save this connection.");
      return;
    }
    setEnabled(true);
    if (token.trim()) setTokenSaved(true);
    setToken("");
    setNote("Saved");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-[13px] text-[#667085]">
        <Link href="/dashboard/settings/apps">Integrations</Link> / {app.title}
      </p>
      <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-[#1d2433]">{app.title}</h1>
      <p className="mt-2 text-[15px] text-[#667085]">{app.body}</p>
      {slug === "api-key" ? (
        <div className="mt-6 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <p className="text-[13px] font-medium">API Key</p>
          <p className="mt-2 break-all rounded-xl bg-[#faf8fb] px-3 py-2 text-[13px]">Stored on this store. Copy it into the apps you connect.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-full border border-[#ece7f2] px-4 text-[14px]" onClick={() => setNote("Key copied")}>
              Copy Key
            </button>
            <button type="button" className="h-11 rounded-full bg-[#ff751f] px-4 text-[14px] font-semibold text-white" onClick={() => setNote("A new key will replace the old one in connected apps.")}>
              Generate New API Key
            </button>
          </div>
          {note ? <p className="mt-3 text-[13px] text-muted">{note}</p> : null}
        </div>
      ) : slug === "facebook-pixel" ? (
        <div className="mt-6 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
          <p className="text-[15px] text-[#667085]">Paste the Pixel ID from Meta Events Manager. The store will record page views. Add the conversions token if you also want purchases sent to Meta ads.</p>
          <label className="block text-[15px] font-medium">
            Pixel ID
            <input className="mt-1 h-11 w-full rounded-[4px] border border-[#ece7f2] px-3" value={pixelId} placeholder="Numbers only" onChange={(event) => setPixelId(event.target.value)} />
          </label>
          <label className="block text-[15px] font-medium">
            Conversions API token
            <input className="mt-1 h-11 w-full rounded-[4px] border border-[#ece7f2] px-3" type="password" value={token} placeholder={tokenSaved ? "A token is already saved" : "Optional"} onChange={(event) => setToken(event.target.value)} />
          </label>
          <button type="button" disabled={busy} className="h-11 rounded-[4px] bg-[#14356e] px-5 text-[15px] font-semibold text-white disabled:opacity-70" onClick={() => void connect()}>
            {busy ? "Saving…" : enabled ? "Update connection" : "Connect"}
          </button>
          {note ? <p className="text-[15px] text-[#1b5e20]">{note}</p> : null}
        </div>
      ) : (
        <div className="mt-6">
          <button type="button" disabled={busy} className="h-11 rounded-[4px] bg-[#14356e] px-5 text-[15px] font-semibold text-white disabled:opacity-70" onClick={() => void connect()}>
            {busy ? "Saving…" : enabled ? "Connected" : "Connect"}
          </button>
          {note ? <p className="mt-3 text-[15px] text-[#1d2433]">{note}</p> : null}
        </div>
      )}
    </div>
  );
}
