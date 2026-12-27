"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/platform/admin-shell";
import { Avatar, PlanBadge, StatusBadge } from "@/components/platform/admin-ui";
import type { PlatformAnalytics, StoreRank } from "@/lib/platform/analytics";

function Metric({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <article className="rounded-2xl border border-[#e6e0d8] bg-white p-5 shadow-[0_1px_0_rgba(23,28,39,0.04)]">
      <p className="text-[13px] font-medium text-[#667085]">{label}</p>
      <p className="mt-2 text-[28px] font-semibold tracking-tight text-[#171c27]">{value}</p>
      {hint ? <p className="mt-1 text-[12px] leading-5 text-[#98a2b3]">{hint}</p> : null}
    </article>
  );
}

function RankTable({
  title,
  rows,
  metric,
}: {
  title: string;
  rows: StoreRank[];
  metric: "visits" | "sales" | "earnings";
}) {
  return (
    <section className="rounded-2xl border border-[#e6e0d8] bg-white p-5">
      <h2 className="text-[16px] font-semibold text-[#171c27]">{title}</h2>
      {rows.length ? (
        <ol className="mt-3 divide-y divide-[#f2eee8]">
          {rows.map((row, index) => (
            <li key={row.id} className="flex items-center gap-3 py-3">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#fff4ec] text-[12px] font-semibold text-[#ff751f]">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/stores/${row.id}`} className="block truncate font-medium text-[#171c27] hover:text-[#ff751f]">
                  {row.name}
                </Link>
                <p className="truncate text-[12px] text-[#667085]">{row.domain}</p>
              </div>
              <div className="text-right">
                <p className="text-[14px] font-semibold text-[#171c27]">
                  {metric === "visits" ? row.visits : metric === "earnings" ? row.earningsLabel : row.salesLabel}
                </p>
                <p className="text-[12px] text-[#667085]">
                  {metric === "visits" ? `${row.salesLabel} sales` : `${row.orders} ${row.orders === 1 ? "order" : "orders"}`}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-[14px] text-[#667085]">No stores yet.</p>
      )}
    </section>
  );
}

export function AdminDashboard({ data }: { data: PlatformAnalytics }) {
  const [query, setQuery] = useState("");
  const maxVisits = Math.max(1, ...data.visitTrend.map((day) => day.count));
  const maxSales = Math.max(1, ...data.salesTrend.map((day) => day.sales));
  const stores = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.storesDirectory.slice(0, 12);
    return data.storesDirectory.filter((store) =>
      [store.name, store.domain, store.email, store.plan, store.city || ""].some((value) => value.toLowerCase().includes(q)),
    );
  }, [data.storesDirectory, query]);

  return (
    <AdminShell title="Overview" subtitle="Live Yangaa platform numbers">
      <div className="space-y-5">
        {data.visits.unavailable ? (
          <p className="rounded-2xl border border-[#f3d2b3] bg-[#fff6f0] px-4 py-3 text-[14px] text-[#9a3412]">
            Visit tracking is unavailable until the shop visits table is in place. Sales, earnings, stores, and users still show.
          </p>
        ) : null}
        {data.earnings.paidOrdersWithoutLedger ? (
          <p className="rounded-2xl border border-[#e6e0d8] bg-white px-4 py-3 text-[14px] text-[#667085]">
            Yangaa earnings are the recorded payout-ledger fees only. {data.earnings.paidOrdersWithoutLedger} paid{" "}
            {data.earnings.paidOrdersWithoutLedger === 1 ? "order has" : "orders have"} no ledger row, so those sales are in total sales
            and not in Yangaa earnings.
          </p>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Total sales on Yangaa"
            value={data.orders.salesLabel}
            hint={`Paid orders only · ${data.orders.salesTodayLabel} today · ${data.orders.salesWeekLabel} this week`}
          />
          <Metric
            label="Yangaa earnings"
            value={data.earnings.totalLabel}
            hint={`Recorded ledger fees · ${data.earnings.weekLabel} this week`}
          />
          <Metric
            label="Merchant share"
            value={data.earnings.merchantShareLabel}
            hint={`${data.earnings.availablePayoutsLabel} available · ${data.earnings.pendingPayoutsLabel} pending`}
          />
          <Metric label="Paid orders" value={data.orders.paid} hint={`${data.orders.total} orders · ${data.orders.pending} pending`} />
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Stores created" value={data.stores.total} hint={`${data.stores.week} this week · ${data.stores.month} this month`} />
          <Metric label="Users" value={data.users.total} hint={`${data.users.week} joined this week`} />
          <Metric
            label="Total visits"
            value={data.visits.unavailable ? "—" : data.visits.total}
            hint={data.visits.unavailable ? "Tracking unavailable" : `${data.visits.today} today · ${data.visits.week} this week`}
          />
          <Metric label="Customers" value={data.customers.total} hint={`${data.products.active} active products`} />
        </section>

        <section className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#e6e0d8] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[16px] font-semibold text-[#171c27]">Sales over 14 days</h2>
              <p className="text-[12px] text-[#667085]">{data.orders.salesMonthLabel} this month</p>
            </div>
            <div className="mt-4 flex h-36 items-end gap-1.5">
              {data.salesTrend.map((day) => (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-[#171c27]"
                    style={{ height: `${Math.max(6, (day.sales / maxSales) * 100)}%` }}
                    title={`${day.label}: ${day.salesLabel}`}
                  />
                  <span className="hidden text-[10px] text-[#98a2b3] sm:block">{day.label.split(" ")[1]}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-[#e6e0d8] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[16px] font-semibold text-[#171c27]">Visits over 14 days</h2>
              <p className="text-[12px] text-[#667085]">{data.visits.week} this week</p>
            </div>
            <div className="mt-4 flex h-36 items-end gap-1.5">
              {data.visitTrend.map((day) => (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-[#ff751f]"
                    style={{ height: `${Math.max(6, (day.count / maxVisits) * 100)}%` }}
                    title={`${day.label}: ${day.count}`}
                  />
                  <span className="hidden text-[10px] text-[#98a2b3] sm:block">{day.label.split(" ")[1]}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-3 lg:grid-cols-3">
          <RankTable title="Best stores by sales" rows={data.bestBySales} metric="sales" />
          <RankTable title="Best stores by Yangaa earnings" rows={data.bestByEarnings} metric="earnings" />
          <RankTable title="Best stores by visits" rows={data.bestByVisits} metric="visits" />
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f2eee8] px-5 py-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#171c27]">Stores</h2>
              <p className="text-[12px] text-[#667085]">Open a store record or the live storefront</p>
            </div>
            <div className="flex w-full max-w-md items-center gap-2">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search stores"
                className="h-10 w-full rounded-full border border-[#e6e0d8] px-3 text-[14px] outline-none focus:border-[#ff751f]"
              />
              <Link href="/admin/stores" className="shrink-0 text-[13px] font-medium text-[#ff751f]">
                View all
              </Link>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[14px]">
              <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
                <tr>
                  <th className="px-5 py-2 font-medium">Store</th>
                  <th className="px-5 py-2 font-medium">Plan</th>
                  <th className="px-5 py-2 font-medium">Visits</th>
                  <th className="px-5 py-2 font-medium">Sales</th>
                  <th className="px-5 py-2 font-medium">Yangaa</th>
                  <th className="px-5 py-2 font-medium">Check</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((store) => (
                  <tr key={store.id} className="border-t border-[#f2eee8] hover:bg-[#faf8f5]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={store.name} />
                        <div>
                          <Link href={`/admin/stores/${store.id}`} className="font-medium text-[#171c27] hover:text-[#ff751f]">
                            {store.name}
                          </Link>
                          <p className="text-[12px] text-[#667085]">{store.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <PlanBadge plan={store.plan} />
                    </td>
                    <td className="px-5 py-3">{store.visits}</td>
                    <td className="px-5 py-3">{store.salesLabel}</td>
                    <td className="px-5 py-3">{store.earningsLabel}</td>
                    <td className="px-5 py-3">
                      <a href={store.href} target="_blank" rel="noopener noreferrer" className="font-medium text-[#ff751f]">
                        Open store
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-3 lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
            <div className="flex items-center justify-between border-b border-[#f2eee8] px-5 py-4">
              <h2 className="text-[16px] font-semibold text-[#171c27]">Recent orders</h2>
              <Link href="/admin/orders" className="text-[13px] font-medium text-[#ff751f]">
                View all
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-[14px]">
                <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
                  <tr>
                    <th className="px-5 py-2 font-medium">Order</th>
                    <th className="px-5 py-2 font-medium">Store</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                    <th className="px-5 py-2 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id} className="border-t border-[#f2eee8] hover:bg-[#faf8f5]">
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#171c27]">{order.name}</p>
                        <p className="text-[12px] text-[#667085]">{order.email || "Guest"}</p>
                      </td>
                      <td className="px-5 py-3">
                        <Link href={`/admin/stores/${order.shopId}`} className="hover:text-[#ff751f]">
                          {order.shopName}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3">{order.totalLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
            <div className="flex items-center justify-between border-b border-[#f2eee8] px-5 py-4">
              <h2 className="text-[16px] font-semibold text-[#171c27]">Recent merchants</h2>
              <Link href="/admin/merchants" className="text-[13px] font-medium text-[#ff751f]">
                View all
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-[14px]">
                <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
                  <tr>
                    <th className="px-5 py-2 font-medium">Merchant</th>
                    <th className="px-5 py-2 font-medium">Stores</th>
                    <th className="px-5 py-2 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.merchants.map((merchant) => (
                    <tr key={merchant.id} className="border-t border-[#f2eee8] hover:bg-[#faf8f5]">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={merchant.name} />
                          <div>
                            <p className="font-medium text-[#171c27]">{merchant.name}</p>
                            <p className="text-[12px] text-[#667085]">{merchant.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">{merchant.stores}</td>
                      <td className="px-5 py-3 text-[#667085]">{merchant.joinedLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
