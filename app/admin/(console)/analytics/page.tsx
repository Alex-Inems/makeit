"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/admin/ui";

type Analytics = {
  stats?: {
    salesLabel: string;
    orderCount: number;
    customerCount: number;
    visitsToday: number;
    visitsWeek: number;
    visitsTotal: number;
    uniqueVisitors: number;
    uniqueCustomers: number;
    uniqueGuests: number;
    visitsUnavailable?: boolean;
    windowDays?: number;
  };
  trend?: Array<{ day: string; label: string; count: number }>;
  pages?: Array<{ path: string; count: number; share: number }>;
  shoppers?: VisitorRow[];
  guests?: VisitorRow[];
  pagination?: {
    shoppers: { page: number; pageSize: number; total: number };
    guests: { page: number; pageSize: number; total: number };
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
};

type VisitorRow = {
  key: string;
  label: string;
  email: string | null;
  phone: string | null;
  customerId: string | null;
  kind: "customer" | "guest";
  visits: number;
  lastVisit: string;
  lastPath: string;
};

function when(value: string) {
  try {
    return new Date(value).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

function pathLabel(path: string) {
  if (!path || path === "/") return "Home";
  return path;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [shopperPage, setShopperPage] = useState(1);
  const [guestPage, setGuestPage] = useState(1);
  const [showGuests, setShowGuests] = useState(false);

  const load = useCallback(async (nextShopperPage: number, nextGuestPage: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/shop/analytics?shoppers_page=${nextShopperPage}&guests_page=${nextGuestPage}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not load analytics");
      setData(json);
      setShopperPage(json.pagination?.shoppers?.page || nextShopperPage);
      setGuestPage(json.pagination?.guests?.page || nextGuestPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(1, 1);
  }, [load]);

  const stats = data?.stats;
  const trend = data?.trend ?? [];
  const pages = data?.pages ?? [];
  const maxTrend = useMemo(() => Math.max(1, ...trend.map((d) => d.count)), [trend]);
  const maxPage = useMemo(() => Math.max(1, ...pages.map((p) => p.count)), [pages]);

  const shopperPages = Math.max(1, Math.ceil((data?.pagination?.shoppers.total || 0) / (data?.pagination?.shoppers.pageSize || 12)));
  const guestPages = Math.max(1, Math.ceil((data?.pagination?.guests.total || 0) / (data?.pagination?.guests.pageSize || 12)));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Analytics"
        subtitle="Traffic and sales for this store — built for busy shops, not endless lists."
      />
      {error ? <Card className="mb-4 p-4 text-sm text-danger">{error}</Card> : null}
      {stats?.visitsUnavailable ? (
        <Card className="mb-4 p-4 text-sm text-muted">
          Visit tracking needs the latest SQL migration (`0010_shop_visits.sql`). Sales and customers still show below.
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[13px] text-muted">Visits today</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums">{loading && !stats ? "…" : (stats?.visitsToday ?? "—")}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">This week</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums">{stats?.visitsWeek ?? "—"}</p>
          <p className="mt-1 text-[12px] text-muted">
            {stats?.uniqueVisitors ?? 0} unique · {stats?.uniqueCustomers ?? 0} signed in
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">All time</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums">{stats?.visitsTotal ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">Customers</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums">{stats?.customerCount ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">Orders</p>
          <p className="mt-1 text-[22px] font-semibold tabular-nums">{stats?.orderCount ?? "—"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[13px] text-muted">Sales</p>
          <p className="mt-1 text-[22px] font-semibold">{stats?.salesLabel ?? "—"}</p>
        </Card>
      </div>

      <Card className="mt-4 p-4">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold">Last 14 days</h2>
            <p className="text-[12px] text-muted">Page views recorded on your storefront</p>
          </div>
          <p className="text-[12px] text-muted tabular-nums">{stats?.visitsWeek ?? 0} this week</p>
        </div>
        {trend.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-muted">No traffic in this window yet.</p>
        ) : (
          <div className="flex h-36 items-end gap-1.5 sm:gap-2">
            {trend.map((day) => {
              const height = Math.max(4, Math.round((day.count / maxTrend) * 100));
              return (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[10px] tabular-nums text-muted">{day.count || ""}</span>
                  <div
                    className="w-full rounded-t-md bg-accent/85 transition-[height]"
                    style={{ height: `${height}%` }}
                    title={`${day.label}: ${day.count}`}
                  />
                  <span className="truncate text-[10px] text-muted">{day.label.split(",")[0]}</span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="mt-4 p-4">
        <h2 className="text-[15px] font-semibold">Popular pages</h2>
        <p className="mt-1 text-[12px] text-muted">Where people spent time this week</p>
        {pages.length === 0 ? (
          <p className="mt-6 pb-2 text-center text-[13px] text-muted">No page hits yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {pages.map((page) => (
              <li key={page.path}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="truncate font-medium">{pathLabel(page.path)}</span>
                  <span className="shrink-0 tabular-nums text-muted">
                    {page.count} · {page.share}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#f0ece8]">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.max(6, Math.round((page.count / maxPage) * 100))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div>
            <h2 className="text-[15px] font-semibold">Signed-in shoppers</h2>
            <p className="text-[12px] text-muted">People with an account who visited this week</p>
          </div>
          <Badge tone="info">{data?.pagination?.shoppers.total ?? 0}</Badge>
        </div>
        {(data?.shoppers ?? []).length === 0 ? (
          <EmptyState
            title="No signed-in visits yet"
            description="When customers log in and browse, they’ll show up here with contact details."
          />
        ) : (
          <>
            <ul>
              {(data?.shoppers ?? []).map((visitor) => (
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
                      <p className="truncate text-[12px] text-muted">
                        {[visitor.email, visitor.phone].filter(Boolean).join(" · ") || "Signed in"}
                      </p>
                      <p className="text-[12px] text-muted">
                        {when(visitor.lastVisit)} · {pathLabel(visitor.lastPath)}
                      </p>
                    </div>
                    <p className="shrink-0 text-[15px] font-semibold tabular-nums">{visitor.visits}</p>
                  </div>
                </li>
              ))}
            </ul>
            {shopperPages > 1 ? (
              <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
                <Button
                  variant="secondary"
                  disabled={loading || shopperPage <= 1}
                  onClick={() => void load(shopperPage - 1, guestPage)}
                >
                  Previous
                </Button>
                <p className="text-[12px] text-muted">
                  Page {shopperPage} of {shopperPages}
                </p>
                <Button
                  variant="secondary"
                  disabled={loading || shopperPage >= shopperPages}
                  onClick={() => void load(shopperPage + 1, guestPage)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </>
        )}
      </Card>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div>
            <h2 className="text-[15px] font-semibold">Anonymous traffic</h2>
            <p className="text-[12px] text-muted">
              {stats?.uniqueGuests ?? 0} unique guests this week — shown as codes, not names
            </p>
          </div>
          <Button variant="secondary" onClick={() => setShowGuests((open) => !open)}>
            {showGuests ? "Hide list" : "Browse guests"}
          </Button>
        </div>
        {!showGuests ? (
          <p className="border-t border-line px-4 py-4 text-[13px] text-muted">
            Guest lists stay closed by default so thousands of visits don’t flood this page. Open only when you need
            them.
          </p>
        ) : (data?.guests ?? []).length === 0 ? (
          <p className="border-t border-line px-4 py-6 text-[13px] text-muted">No anonymous visits this week.</p>
        ) : (
          <>
            <ul>
              {(data?.guests ?? []).map((visitor) => (
                <li key={visitor.key} className="border-t border-line px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{visitor.label}</p>
                      <p className="text-[12px] text-muted">
                        {when(visitor.lastVisit)} · {pathLabel(visitor.lastPath)}
                      </p>
                    </div>
                    <p className="shrink-0 text-[15px] font-semibold tabular-nums">{visitor.visits}</p>
                  </div>
                </li>
              ))}
            </ul>
            {guestPages > 1 ? (
              <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
                <Button
                  variant="secondary"
                  disabled={loading || guestPage <= 1}
                  onClick={() => void load(shopperPage, guestPage - 1)}
                >
                  Previous
                </Button>
                <p className="text-[12px] text-muted">
                  Page {guestPage} of {guestPages}
                </p>
                <Button
                  variant="secondary"
                  disabled={loading || guestPage >= guestPages}
                  onClick={() => void load(shopperPage, guestPage + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </>
        )}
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
            (data?.customers ?? []).slice(0, 8).map((customer) => {
              const name =
                [customer.first_name, customer.last_name].filter(Boolean).join(" ").trim() ||
                customer.email ||
                "Customer";
              return (
                <li key={customer.id} className="border-t border-line">
                  <Link
                    href={`/admin/customers/${customer.id}`}
                    className="flex min-h-14 items-center justify-between gap-3 px-4 py-3"
                  >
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

      <p className="mt-4 px-1 text-[12px] leading-relaxed text-muted">
        First-party store analytics only: page path + anonymous cookie or signed-in customer. No ad pixels, no IP
        log in this product. Keep a privacy note on your store if you sell in regions that expect one.
      </p>
    </div>
  );
}
