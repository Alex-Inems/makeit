"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MarketingCta, MarketingEmpty, MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

type Automation = {
  id: string;
  name: string;
  trigger: string | null;
  enabled: boolean;
  definition?: { subject?: string; body?: string } | null;
};

const LABELS: Record<string, string> = {
  subscriber_joined: "New subscriber",
  order_paid: "After purchase",
  abandoned_checkout: "Abandoned checkout",
};

const STANDARDS = [
  {
    trigger: "subscriber_joined",
    title: "New subscriber",
    copy: "Welcome someone the moment they join the list.",
    name: "Welcome a subscriber",
    subject: "You are on the list",
    body: "Thanks for joining {{shop}}.\n\nNew drops and notes will come to this inbox.",
  },
  {
    trigger: "order_paid",
    title: "After purchase",
    copy: "Confirm the order and leave the door open for a reply.",
    name: "Order received",
    subject: "We received your order",
    body: "{{shop}} received your payment.\n\nWe will follow up from this address if anything else is needed.",
  },
  {
    trigger: "abandoned_checkout",
    title: "Abandoned checkout",
    copy: "Write to someone who started checkout and did not pay.",
    name: "Checkout still open",
    subject: "You left something in the cart",
    body: "Your checkout at {{shop}} is still open.\n\nGo back to the shop when you are ready to finish.",
  },
];

export default function Page() {
  const [rows, setRows] = useState<Automation[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  function load() {
    return fetch("/api/shop/resources?type=automations")
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          window.location.replace("/dashboard/login");
          return;
        }
        setRows(json.rows ?? []);
        setError(json.error || "");
      })
      .catch(() => setError("Could not load automations"));
  }

  useEffect(() => {
    void load();
  }, []);

  const enabled = useMemo(() => rows.filter((row) => row.enabled).length, [rows]);

  async function addStandard(item: (typeof STANDARDS)[number]) {
    setBusy(item.trigger);
    setError("");
    const res = await fetch("/api/shop/mail/automations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setError(json.error || "Could not add that email");
      return;
    }
    window.location.assign(`/dashboard/marketing/automations/${json.id}`);
  }

  return (
    <div className="mkt-page">
      <MarketingHeader
        title="Automatic emails"
        subtitle="Each note goes out on its own when the moment happens. Write the words, or add another note for the same moment."
        action={<MarketingCta href="/dashboard/marketing/automations/new">Add an email</MarketingCta>}
      />
      <MarketingStats
        items={[
          { label: "Emails", value: String(rows.length) },
          { label: "Turned on", value: String(enabled) },
          { label: "Paused", value: String(rows.length - enabled) },
        ]}
      />
      {error ? <p className="mb-3 text-[14px] text-danger">{error}</p> : null}
      <div className="mkt-grid mb-4">
        {STANDARDS.map((item) => {
          const existing = rows.find((row) => row.trigger === item.trigger);
          return (
            <article key={item.trigger} className="mkt-card">
              <span className="mkt-chip">{existing ? "Ready" : "Standard"}</span>
              <h2 className="mkt-card-title mt-3">{item.title}</h2>
              <p className="mkt-card-copy">{item.copy}</p>
              {existing ? (
                <Link href={`/dashboard/marketing/automations/${existing.id}`} className="mkt-cta mt-3 inline-flex">
                  Edit message
                </Link>
              ) : (
                <button type="button" disabled={busy === item.trigger} onClick={() => void addStandard(item)} className="mkt-cta mt-3">
                  {busy === item.trigger ? "Adding…" : "Set up"}
                </button>
              )}
            </article>
          );
        })}
      </div>
      {rows.length === 0 ? (
        <MarketingEmpty
          title="No automatic emails yet"
          description="Set up the welcome, the order note, and the checkout reminder. You can rewrite every line."
        />
      ) : (
        <div className="mkt-list">
          {rows.map((row) => (
            <Link key={row.id} href={`/dashboard/marketing/automations/${row.id}`} className="mkt-row flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="mkt-card-title">{row.name}</p>
                <p className="mkt-card-copy">{LABELS[row.trigger || ""] || "Custom"} · {row.definition?.subject || "No subject yet"}</p>
              </div>
              <span className={`mkt-chip ${row.enabled ? "is-on" : ""}`}>{row.enabled ? "On" : "Off"}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
