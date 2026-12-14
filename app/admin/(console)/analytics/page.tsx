"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { visitPageTitle } from "@/lib/shop/analytics-agg";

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
  pages?: Array<{ path: string; title?: string; count: number; share: number }>;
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

function pathLabel(path: string, title?: string) {
  return title || visitPageTitle(path);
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

      <section className="analytics-visits">
        <div className="analytics-visits-hero">
          <div>
            <p className="analytics-eyebrow">Store visits</p>
            <p className="analytics-big">{loading && !stats ? "…" : (stats?.visitsToday ?? 0)}</p>
            <p className="analytics-big-label">today</p>
          </div>
          <dl className="analytics-visits-side">
            <div>
              <dt>This week</dt>
              <dd>{stats?.visitsWeek ?? "—"}</dd>
            </div>
            <div>
              <dt>Unique</dt>
              <dd>{stats?.uniqueVisitors ?? "—"}</dd>
            </div>
            <div>
              <dt>Signed in</dt>
              <dd>{stats?.uniqueCustomers ?? "—"}</dd>
            </div>
            <div>
              <dt>All time</dt>
              <dd>{stats?.visitsTotal ?? "—"}</dd>
            </div>
          </dl>
        </div>

        <div className="analytics-trend">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="text-[15px] font-semibold">Last 14 days</h2>
            <p className="text-[12px] text-muted tabular-nums">{stats?.visitsWeek ?? 0} this week</p>
          </div>
          {trend.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-muted">No visits yet — share your shop link.</p>
          ) : (
            <div className="analytics-bars" role="img" aria-label="Visits over the last 14 days">
              {trend.map((day) => {
                const height = Math.max(8, Math.round((day.count / maxTrend) * 100));
                return (
                  <div key={day.day} className="analytics-bar" title={`${day.label}: ${day.count}`}>
                    <span className="analytics-bar-count">{day.count || ""}</span>
                    <div className="analytics-bar-fill" style={{ height: `${height}%` }} />
                    <span className="analytics-bar-day">{day.label.split(",")[0]}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="analytics-pages">
          <div className="analytics-pages-head">
            <div>
              <h2 className="text-[15px] font-semibold">Pages visited</h2>
              <p className="mt-1 text-[12px] text-muted">Where shoppers spent time this week</p>
            </div>
            {pages.length ? (
              <p className="analytics-pages-total tabular-nums">{pages.reduce((sum, p) => sum + p.count, 0)} views</p>
            ) : null}
          </div>
          {pages.length === 0 ? (
            <p className="mt-8 pb-2 text-center text-[13px] text-muted">No page views yet.</p>
          ) : (
            <ol className="analytics-page-list">
              {pages.map((page, index) => {
                const title = pathLabel(page.path, page.title);
                const width = Math.max(10, Math.round((page.count / maxPage) * 100));
                return (
                  <li key={page.path} className="analytics-page-row">
                    <span className={`analytics-page-rank${index === 0 ? " is-top" : ""}`} aria-hidden="true">
                      {index + 1}
                    </span>
                    <div className="analytics-page-main">
                      <div className="analytics-page-line">
                        <div className="min-w-0">
                          <p className="analytics-page-title">{title}</p>
                          {title !== page.path ? (
                            <p className="analytics-page-path" title={page.path}>
                              {page.path}
                            </p>
                          ) : null}
                        </div>
                        <div className="analytics-page-meta">
                          <span className="analytics-page-count tabular-nums">{page.count}</span>
                          <span className="analytics-page-share tabular-nums">{page.share}%</span>
                        </div>
                      </div>
                      <div className="analytics-page-track" aria-hidden="true">
                        <div className="analytics-page-fill" style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </section>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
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
