"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MarketingBack, MarketingHeader } from "@/components/admin/marketing-ui";

const CHANNELS = ["Email", "WhatsApp", "SMS"] as const;

export default function Page() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("Email");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    if (channel !== "Email") {
      setSaving(false);
      setError("Email is the channel that sends through Yangaa. WhatsApp and SMS are not connected yet.");
      return;
    }
    const res = await fetch("/api/shop/mail/campaign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        subject: form.get("subject"),
        body: form.get("body"),
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save campaign");
      return;
    }
    router.push("/dashboard/marketing");
  }

  return (
    <div className="mkt-page">
      <MarketingBack href="/dashboard/marketing">Back to campaigns</MarketingBack>
      <MarketingHeader title="Create campaign" subtitle="Name the campaign and choose where it will go out." />
      <form onSubmit={onSubmit} className="mkt-form">
        <label className="mkt-field">
          Campaign name
          <input name="name" required placeholder="Weekend drop" className="mkt-input" />
        </label>
        <label className="mkt-field">
          Subject
          <input name="subject" required placeholder="New this week" className="mkt-input" />
        </label>
        <label className="mkt-field">
          Message
          <textarea name="body" required placeholder="Write the note your subscribers will read." className="mkt-input" rows={5} />
        </label>
        <div>
          <p className="mkt-field-label">Channel</p>
          <div className="mkt-type-grid">
            {CHANNELS.map((item) => (
              <button key={item} type="button" onClick={() => setChannel(item)} className={`mkt-type ${channel === item ? "is-on" : ""}`}>
                <span className="mkt-card-title">{item}</span>
                <span className="mkt-card-copy">{item === "Email" ? "Reach buyers in their inbox." : item === "WhatsApp" ? "Share a short offer in chat." : "Send a quick text reminder."}</span>
              </button>
            ))}
          </div>
        </div>
        {error ? <p className="text-[14px] text-danger">{error}</p> : null}
        <button type="submit" disabled={saving} className="mkt-cta">
          {saving ? "Sending…" : "Send to subscribers"}
        </button>
      </form>
    </div>
  );
}
