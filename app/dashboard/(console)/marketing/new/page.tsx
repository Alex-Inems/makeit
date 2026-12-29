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
    const res = await fetch("/api/shop/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "marketing_campaigns",
        row: {
          name: form.get("name"),
          channel,
          status: "draft",
        },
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
          {saving ? "Saving…" : "Save campaign"}
        </button>
      </form>
    </div>
  );
}
