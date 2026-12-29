"use client";

import { useEffect, useMemo, useState } from "react";
import { MarketingCta, MarketingEmpty, MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

type Campaign = {
  id: string;
  name: string;
  channel: string | null;
  status: string | null;
  budget: number | null;
};

export default function Page() {
  const [rows, setRows] = useState<Campaign[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/resources?type=marketing_campaigns")
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          window.location.replace("/dashboard/login");
          return;
        }
        setRows(json.rows ?? []);
        setError(json.error || "");
      })
      .catch(() => setError("Could not load campaigns"));
  }, []);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
  }, [q, rows]);

  const live = rows.filter((row) => String(row.status || "").toLowerCase() === "active" || String(row.status || "").toLowerCase() === "sent").length;

  return (
    <div className="mkt-page">
      <MarketingHeader
        title="Email Campaign"
        subtitle="Send offers, launches, and updates to people who already know your shop."
        action={<MarketingCta href="/dashboard/marketing/new">Create campaign</MarketingCta>}
      />
      <MarketingStats
        items={[
          { label: "Campaigns", value: String(rows.length) },
          { label: "Live or sent", value: String(live) },
          { label: "Drafts", value: String(rows.filter((row) => String(row.status || "draft") === "draft").length) },
        ]}
      />
      {error ? <p className="mb-3 text-[14px] text-danger">{error}</p> : null}
      <div className="mkt-toolbar">
        <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search campaigns" className="mkt-search" />
      </div>
      {visible.length === 0 ? (
        <MarketingEmpty
          title="No campaigns yet"
          description="Start with a launch note, a coupon drop, or a restock alert. Your buyers already opted in by shopping with you."
          action={<MarketingCta href="/dashboard/marketing/new">Create campaign</MarketingCta>}
        />
      ) : (
        <div className="mkt-list">
          {visible.map((row) => (
            <article key={row.id} className="mkt-row">
              <div className="min-w-0">
                <p className="mkt-card-title">{row.name}</p>
                <p className="mkt-card-copy">{row.channel || "Email"} · {row.status || "draft"}</p>
              </div>
              <span className="mkt-chip">{row.status || "draft"}</span>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
