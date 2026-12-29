"use client";

import { useEffect, useMemo, useState } from "react";
import { MarketingCta, MarketingEmpty, MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

type Automation = {
  id: string;
  name: string;
  trigger: string | null;
  enabled: boolean;
};

const PRESETS = [
  { title: "Abandoned checkout", copy: "Remind shoppers who started paying and left." },
  { title: "After purchase", copy: "Thank buyers and point them to the next product." },
  { title: "New subscriber", copy: "Welcome people who join your list." },
];

export default function Page() {
  const [rows, setRows] = useState<Automation[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/resources?type=automations")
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
  }, []);

  const enabled = useMemo(() => rows.filter((row) => row.enabled).length, [rows]);

  return (
    <div className="mkt-page">
      <MarketingHeader
        title="Automations"
        subtitle="Set follow-ups once. Yangaa can keep talking to shoppers after they browse, buy, or leave checkout."
        action={<MarketingCta href="/dashboard/marketing/automations/new">Create automation</MarketingCta>}
      />
      <MarketingStats
        items={[
          { label: "Automations", value: String(rows.length) },
          { label: "Turned on", value: String(enabled) },
          { label: "Paused", value: String(rows.length - enabled) },
        ]}
      />
      {error ? <p className="mb-3 text-[14px] text-danger">{error}</p> : null}

      <div className="mkt-grid mb-4">
        {PRESETS.map((item) => (
          <article key={item.title} className="mkt-card">
            <span className="mkt-chip">Suggested</span>
            <h2 className="mkt-card-title mt-3">{item.title}</h2>
            <p className="mkt-card-copy">{item.copy}</p>
          </article>
        ))}
      </div>

      {rows.length === 0 ? (
        <MarketingEmpty
          title="No automations yet"
          description="Start with an abandoned checkout reminder. It recovers sales you already almost made."
          action={<MarketingCta href="/dashboard/marketing/automations/new">Create automation</MarketingCta>}
        />
      ) : (
        <div className="mkt-list">
          {rows.map((row) => (
            <article key={row.id} className="mkt-row">
              <div className="min-w-0">
                <p className="mkt-card-title">{row.name}</p>
                <p className="mkt-card-copy">{row.trigger || "Custom trigger"}</p>
              </div>
              <span className={`mkt-chip ${row.enabled ? "is-on" : ""}`}>{row.enabled ? "On" : "Off"}</span>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
