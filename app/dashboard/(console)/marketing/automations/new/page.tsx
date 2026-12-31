"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MarketingBack, MarketingHeader } from "@/components/admin/marketing-ui";

const TRIGGERS = [
  { id: "abandoned_checkout", title: "Abandoned checkout", copy: "Someone started checkout and did not pay." },
  { id: "order_paid", title: "After purchase", copy: "A shopper completed payment." },
  { id: "subscriber_joined", title: "New subscriber", copy: "Someone joined your list." },
] as const;

export default function Page() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [trigger, setTrigger] = useState<(typeof TRIGGERS)[number]["id"]>("abandoned_checkout");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/shop/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "automations",
        row: {
          name: form.get("name"),
          trigger,
          enabled: true,
          definition: {
            subject: form.get("subject"),
            body: form.get("body"),
          },
        },
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save automation");
      return;
    }
    router.push("/dashboard/marketing/automations");
  }

  return (
    <div className="mkt-page">
      <MarketingBack href="/dashboard/marketing/automations">Back to automations</MarketingBack>
      <MarketingHeader title="Create automation" subtitle="Choose when this follow-up should run." />
      <form onSubmit={onSubmit} className="mkt-form">
        <label className="mkt-field">
          Automation name
          <input name="name" required placeholder="Checkout reminder" className="mkt-input" />
        </label>
        <label className="mkt-field">
          Subject
          <input name="subject" placeholder="You left something in the cart" className="mkt-input" />
        </label>
        <label className="mkt-field">
          Message
          <textarea name="body" placeholder="Leave blank to use the standard note for this trigger." className="mkt-input" rows={4} />
        </label>
        <div>
          <p className="mkt-field-label">Trigger</p>
          <div className="mkt-type-grid">
            {TRIGGERS.map((item) => (
              <button key={item.id} type="button" onClick={() => setTrigger(item.id)} className={`mkt-type ${trigger === item.id ? "is-on" : ""}`}>
                <span className="mkt-card-title">{item.title}</span>
                <span className="mkt-card-copy">{item.copy}</span>
              </button>
            ))}
          </div>
        </div>
        {error ? <p className="text-[14px] text-danger">{error}</p> : null}
        <button type="submit" disabled={saving} className="mkt-cta">
          {saving ? "Saving…" : "Save automation"}
        </button>
      </form>
    </div>
  );
}
