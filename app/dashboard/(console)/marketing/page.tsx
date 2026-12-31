"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
  const [mail, setMail] = useState({ sent: 0, delivered: 0, read: 0, clicks: 0 });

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
    void fetch("/api/shop/mail/stats")
      .then(async (res) => {
        const json = await res.json();
        if (res.ok) setMail({ sent: json.sent || 0, delivered: json.delivered || 0, read: json.read || 0, clicks: json.clicks || 0 });
      })
      .catch(() => undefined);
  }, []);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
  }, [q, rows]);

  return (
    <div className="mkt-page">
      <MarketingHeader
        title="Email Campaign"
        subtitle="Send offers, launches, and updates to people who already know your shop."
        action={<MarketingCta href="/dashboard/marketing/new">Create campaign</MarketingCta>}
      />
      <MarketingStats
        items={[
          { label: "Sent", value: String(mail.sent) },
          { label: "Delivered", value: String(mail.delivered) },
          { label: "Read", value: String(mail.read) },
          { label: "Clicks", value: String(mail.clicks) },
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
            <Link key={row.id} href={`/dashboard/marketing/${row.id}`} className="mkt-row flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="mkt-card-title">{row.name}</p>
                <p className="mkt-card-copy">{row.channel || "Email"} · Open to see sent, read, and clicks</p>
              </div>
              <span className="mkt-chip">{row.status || "draft"}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
