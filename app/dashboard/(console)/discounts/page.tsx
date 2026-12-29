"use client";

import { useEffect, useMemo, useState } from "react";
import { MarketingCta, MarketingEmpty, MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

type Discount = {
  id: string;
  title: string;
  value_type: string;
  value: number;
  starts_at: string | null;
  discount_codes?: Array<{ code?: string; usage_count?: number }> | null;
};

function typeLabel(value: string) {
  if (value === "percentage") return "Percentage off";
  if (value === "fixed_amount") return "Fixed amount";
  if (value === "free_shipping") return "Free shipping";
  return value.replaceAll("_", " ");
}

function valueLabel(row: Discount) {
  if (row.value_type === "percentage") return `${row.value}% off`;
  if (row.value_type === "free_shipping") return "Free shipping";
  return `₦${Number(row.value || 0).toLocaleString("en-NG")}`;
}

export default function Page() {
  const [rows, setRows] = useState<Discount[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/resources?type=discounts")
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          window.location.replace("/dashboard/login");
          return;
        }
        setRows(json.rows ?? []);
        setError(json.error || "");
      })
      .catch(() => setError("Could not load coupons"));
  }, []);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
  }, [q, rows]);

  const uses = rows.reduce((sum, row) => sum + (row.discount_codes ?? []).reduce((inner, code) => inner + Number(code.usage_count || 0), 0), 0);

  return (
    <div className="mkt-page">
      <MarketingHeader
        title="Coupons & Discounts"
        subtitle="Create codes shoppers can use at checkout. Share them on WhatsApp, email, or socials."
        action={<MarketingCta href="/dashboard/discounts/new">Create coupon</MarketingCta>}
      />
      <MarketingStats
        items={[
          { label: "Coupons", value: String(rows.length) },
          { label: "Times used", value: String(uses) },
          { label: "Ready to share", value: String(rows.filter((row) => (row.discount_codes ?? []).some((code) => code.code)).length) },
        ]}
      />
      {error ? <p className="mb-3 text-[14px] text-danger">{error}</p> : null}
      <div className="mkt-toolbar">
        <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search coupons" className="mkt-search" />
      </div>
      {visible.length === 0 ? (
        <MarketingEmpty
          title="No coupons yet"
          description="A well-timed code gives shoppers a reason to buy now. Create your first coupon and share it with your audience."
          action={<MarketingCta href="/dashboard/discounts/new">Create coupon</MarketingCta>}
        />
      ) : (
        <div className="mkt-grid">
          {visible.map((row) => {
            const code = row.discount_codes?.[0]?.code || "No code";
            const used = (row.discount_codes ?? []).reduce((sum, item) => sum + Number(item.usage_count || 0), 0);
            return (
              <article key={row.id} className="mkt-card">
                <div className="mkt-card-top">
                  <span className="mkt-chip">{typeLabel(row.value_type)}</span>
                  <span className="mkt-muted">{used} used</span>
                </div>
                <p className="mkt-code">{code}</p>
                <h2 className="mkt-card-title">{row.title}</h2>
                <p className="mkt-card-copy">{valueLabel(row)}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
