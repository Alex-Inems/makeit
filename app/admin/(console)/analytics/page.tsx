"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/admin/ui";

type Analytics = {
  stats?: {
    salesLabel: string;
    orderCount: number;
    customerCount: number;
    visitsToday: number;
    visitsWeek: number;
    uniqueVisitors: number;
    visitsUnavailable?: boolean;
  };
  customers?: Array<{
    id: string;
    email: string | null;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    orders_count: number;
    total_spent: number;
  }>;
  visitors?: Array<{
    key: string;
    label: string;
    email: string | null;
    phone: string | null;
    customerId: string | null;
    visits: number;
    lastVisit: string;
  }>;
};

function when(value: string) {
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/analytics")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not load analytics");
        return json;
      })
      .then(setData)
      .catch((err: Error) => setError(err.message || "Could not load analytics"));
  }, []);

  const stats = data?.stats;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Analytics" subtitle="Visits, shoppers, and sales for this store" />
      {error ? <Card className="mb-4 p-4 text-sm text-danger">{error}</Card> : null}
      {stats?.visitsUnavailable ? (
        <Card className="mb-4 p-4 text-sm text-muted">
          Visit tracking needs the latest SQL migration (`0010_shop_visits.sql`). Sales and customers still show below.
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[13px] text-muted">Visits today</p>
          <p className="mt-1 text-[22px] font-semibold">{stats?.visitsToday ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">Visits this week</p>
          <p className="mt-1 text-[22px] font-semibold">{stats?.visitsWeek ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">Unique visitors</p>
          <p className="mt-1 text-[22px] font-semibold">{stats?.uniqueVisitors ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">Customers</p>
          <p className="mt-1 text-[22px] font-semibold">{stats?.customerCount ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">Orders</p>
          <p className="mt-1 text-[22px] font-semibold">{stats?.orderCount ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">Sales</p>
          <p className="mt-1 text-[22px] font-semibold">{stats?.salesLabel ?? "—"}</p>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-[15px] font-semibold">Who visited</h2>
        </div>
        <ul>
          {(data?.visitors ?? []).length === 0 ? (
            <li className="px-4 pb-6 text-[13px] text-muted">No visits yet. Share your shop to start tracking.</li>
          ) : (
            (data?.visitors ?? []).map((visitor) => (
              <li key={visitor.key} className="border-t border-line px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {visitor.customerId ? (
                      <Link href={`/admin/customers/${visitor.customerId}`} className="font-medium text-accent">
                        {visitor.label}
                      </Link>
                    ) : (
                      <p className="font-medium">{visitor.label}</p>
                    )}
                    <p className="text-[12px] text-muted">
                      {[visitor.email, visitor.phone].filter(Boolean).join(" · ") || "Anonymous guest"}
                    </p>
                    <p className="text-[12px] text-muted">Last visit {when(visitor.lastVisit)}</p>
                  </div>
                  <p className="shrink-0 text-[15px] font-semibold">{visitor.visits}</p>
                </div>
              </li>
            ))
          )}
        </ul>
      </Card>

      <Card className="mt-4">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-[15px] font-semibold">Customer accounts</h2>
          <Link href="/admin/customers" className="text-[13px] text-accent">
            See all
          </Link>
        </div>
        <ul>
          {(data?.customers ?? []).length === 0 ? (
            <li className="px-4 pb-6 text-[13px] text-muted">No customer accounts yet.</li>
          ) : (
            (data?.customers ?? []).slice(0, 12).map((customer) => {
              const name = [customer.first_name, customer.last_name].filter(Boolean).join(" ").trim() || customer.email || "Customer";
              return (
                <li key={customer.id} className="border-t border-line">
                  <Link href={`/admin/customers/${customer.id}`} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{name}</span>
                      <span className="text-[12px] text-muted">{customer.email || customer.phone || "No contact"}</span>
                    </span>
                    <span className="text-[13px] text-muted">{customer.orders_count || 0} orders</span>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      </Card>
    </div>
  );
}
