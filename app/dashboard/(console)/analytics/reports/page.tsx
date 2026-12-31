"use client";

import { useEffect, useState } from "react";
import { MarketingEmpty, MarketingHeader, MarketingStats } from "@/components/admin/marketing-ui";

type Report = {
  stats?: {
    salesLabel: string;
    weekSalesLabel: string;
    costLabel?: string;
    feeLabel?: string;
    profitLabel?: string;
    orders: number;
    weekOrders: number;
    customers: number;
    visits: number;
    visitsUnavailable?: boolean;
    coupons: number;
    couponUses: number;
    reviewCount: number;
    reviewAverage: number;
  };
  topProducts?: Array<{ title: string; quantity: number; salesLabel: string; profitLabel?: string }>;
  recentOrders?: Array<{ id: string; name: string | null; email: string | null; totalLabel: string; profitLabel?: string; created_at: string }>;
  reviews?: Array<{
    id: string;
    kind: "shop" | "product";
    author_name: string;
    rating: number;
    title: string | null;
    body: string;
    created_at: string;
    product_title?: string | null;
  }>;
  error?: string;
};

function stars(rating: number) {
  return "★★★★★".slice(0, rating) + "☆☆☆☆☆".slice(0, 5 - rating);
}

function when(iso: string) {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function exportCsv(report: Report) {
  const lines = [
    ["Section", "Name", "Value", "Date"].join(","),
    ...((report.topProducts ?? []).map((row) => ["Product", row.title, row.salesLabel, String(row.quantity)].join(","))),
    ...((report.recentOrders ?? []).map((row) => ["Order", row.name || row.email || "Order", row.totalLabel, when(row.created_at)].join(","))),
    ...((report.reviews ?? []).map((row) => ["Review", row.author_name, String(row.rating), when(row.created_at)].join(","))),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "yangaa-reports.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function Page() {
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/reports")
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401) {
          window.location.replace("/dashboard/login");
          return;
        }
        setData(json);
        setError(json.error || "");
      })
      .catch(() => setError("Could not load reports"));
  }, []);

  const stats = data?.stats;
  const reviews = data?.reviews ?? [];
  const products = data?.topProducts ?? [];
  const orders = data?.recentOrders ?? [];

  return (
    <div className="mkt-page">
      <MarketingHeader
        eyebrow="Analytics"
        title="Reports"
        subtitle="Revenue, Yangaa’s 4% fee, supplier cost, profit, and what buyers are saying."
        action={
          <button type="button" className="mkt-cta" onClick={() => exportCsv(data || {})}>
            Export CSV
          </button>
        }
      />
      {error ? <p className="mb-3 text-[14px] text-danger">{error}</p> : null}
      <MarketingStats
        items={[
          { label: "Revenue", value: stats?.salesLabel ?? "—" },
          { label: "Supplier cost", value: stats?.costLabel ?? "—" },
          { label: "Yangaa fee, included in the price", value: stats?.feeLabel ?? "—" },
          { label: "Profit", value: stats?.profitLabel ?? "—" },
          { label: "This week", value: stats?.weekSalesLabel ?? "—" },
          { label: "Orders", value: stats ? String(stats.orders) : "—" },
          { label: "Customers", value: stats ? String(stats.customers) : "—" },
          { label: "Visits", value: stats?.visitsUnavailable ? "—" : String(stats?.visits ?? "—") },
          { label: "Reviews", value: stats ? `${stats.reviewAverage || 0} · ${stats.reviewCount}` : "—" },
        ]}
      />

      <div className="rpt-split">
        <section className="mkt-card">
          <h2 className="mkt-card-title">Top products</h2>
          {products.length === 0 ? (
            <p className="mkt-card-copy mt-3">Paid sales will rank products here.</p>
          ) : (
            <ul className="rpt-list">
              {products.map((row) => (
                <li key={row.title} className="rpt-line">
                  <span className="min-w-0 truncate">{row.title}</span>
                  <span className="mkt-muted">{row.quantity} sold</span>
                  <span className="text-right">
                    <span className="block font-semibold">{row.salesLabel}</span>
                    {row.profitLabel ? <span className="mkt-muted">Profit {row.profitLabel}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="mkt-card">
          <h2 className="mkt-card-title">Recent paid orders</h2>
          {orders.length === 0 ? (
            <p className="mkt-card-copy mt-3">No paid orders yet.</p>
          ) : (
            <ul className="rpt-list">
              {orders.map((row) => (
                <li key={row.id} className="rpt-line">
                  <span className="min-w-0 truncate">{row.name || row.email || "Order"}</span>
                  <span className="mkt-muted">{when(row.created_at)}</span>
                  <span className="text-right">
                    <span className="block font-semibold">{row.totalLabel}</span>
                    {row.profitLabel ? <span className="mkt-muted">Profit {row.profitLabel}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mkt-card mt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="mkt-card-title">Reviews</h2>
            <p className="mkt-card-copy mt-1">
              {stats?.reviewCount
                ? `${stats.reviewCount} published reviews · ${stats.reviewAverage} average`
                : "Shop and product reviews show here once buyers leave them."}
            </p>
          </div>
          <span className="mkt-chip">{stats?.couponUses ?? 0} coupon uses</span>
        </div>
        {reviews.length === 0 ? (
          <MarketingEmpty title="No reviews yet" description="Buyers can review the shop and products after they purchase. Ratings will land here." />
        ) : (
          <ul className="rpt-reviews">
            {reviews.map((row) => (
              <li key={`${row.kind}-${row.id}`} className="rpt-review">
                <div className="rpt-review-top">
                  <p className="mkt-card-title">{row.author_name}</p>
                  <span className="rpt-stars" aria-label={`${row.rating} of 5`}>
                    {stars(row.rating)}
                  </span>
                </div>
                <p className="mkt-muted">{row.kind === "product" ? row.product_title || "Product" : "Shop review"} · {when(row.created_at)}</p>
                {row.title ? <p className="mt-2 font-semibold text-[#1d2433]">{row.title}</p> : null}
                <p className="mkt-card-copy mt-1">{row.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
