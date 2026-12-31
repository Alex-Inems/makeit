"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MarketingBack, MarketingHeader } from "@/components/admin/marketing-ui";

const LABELS: Record<string, string> = {
  subscriber_joined: "New subscriber",
  order_paid: "After purchase",
  abandoned_checkout: "Abandoned checkout",
};

type Automation = {
  id: string;
  name: string;
  trigger: string | null;
  enabled: boolean;
  definition?: { subject?: string; body?: string } | null;
};

export default function Page() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [row, setRow] = useState<Automation | null>(null);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void fetch("/api/shop/resources?type=automations")
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          window.location.replace("/dashboard/login");
          return;
        }
        const found = ((json.rows ?? []) as Automation[]).find((item) => item.id === params.id) || null;
        setRow(found);
        setMissing(!found);
      })
      .catch(() => setMissing(true));
  }, [params.id]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!row) return;
    setSaving(true);
    setError("");
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/shop/mail/automations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: row.id,
        name: form.get("name"),
        subject: form.get("subject"),
        body: form.get("body"),
        enabled: form.get("enabled") === "on",
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save");
      return;
    }
    setSaved(true);
    router.refresh();
  }

  if (missing) {
    return (
      <div className="mkt-page">
        <MarketingBack href="/dashboard/marketing/automations">Back to automatic emails</MarketingBack>
        <MarketingHeader title="Email not found" subtitle="It may belong to another shop." />
      </div>
    );
  }

  if (!row) return <div className="mkt-page" />;

  return (
    <div className="mkt-page">
      <MarketingBack href="/dashboard/marketing/automations">Back to automatic emails</MarketingBack>
      <MarketingHeader
        title={row.name}
        subtitle={`${LABELS[row.trigger || ""] || "Automatic email"}. Use {{shop}} where the shop name should appear.`}
      />
      <form onSubmit={onSubmit} className="mkt-form">
        <label className="mkt-field">
          Name
          <input name="name" required defaultValue={row.name} className="mkt-input" />
        </label>
        <label className="mkt-field">
          Subject
          <input name="subject" required defaultValue={row.definition?.subject || ""} placeholder="The subject line" className="mkt-input" />
        </label>
        <label className="mkt-field">
          Message
          <textarea name="body" required defaultValue={row.definition?.body || ""} className="mkt-input" rows={7} />
        </label>
        <label className="mkt-field flex items-center gap-2">
          <input name="enabled" type="checkbox" defaultChecked={row.enabled} />
          Send this email when the moment happens
        </label>
        {error ? <p className="text-[14px] text-danger">{error}</p> : null}
        {saved ? <p className="text-[14px] text-[#027a48]">Saved.</p> : null}
        <button type="submit" disabled={saving} className="mkt-cta">
          {saving ? "Saving…" : "Save email"}
        </button>
      </form>
    </div>
  );
}
