"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/platform/admin-shell";
import { Avatar, PlanBadge, SearchField, StatusBadge } from "@/components/platform/admin-ui";
import type { PlatformAnalytics, StoreRank } from "@/lib/platform/analytics";

function Metric({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <article className="min-w-0 rounded-2xl border border-[#e6e0d8] bg-white p-4 shadow-[0_1px_0_rgba(23,28,39,0.04)] sm:p-5">
      <p className="text-[12px] font-medium text-[#667085] sm:text-[13px]">{label}</p>
      <p className="mt-2 break-words text-[22px] font-semibold tracking-tight text-[#171c27] sm:text-[28px]">{value}</p>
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
    <section className="min-w-0 rounded-2xl border border-[#e6e0d8] bg-white p-4 sm:p-5">
      <h2 className="text-[15px] font-semibold text-[#171c27] sm:text-[16px]">{title}</h2>
      {rows.length ? (
        <ol className="mt-3 divide-y divide-[#f2eee8]">
          {rows.map((row, index) => (
            <li key={row.id} className="flex items-center gap-3 py-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#fff4ec] text-[12px] font-semibold text-[#ff751f]">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/stores/${row.id}`} className="block truncate font-medium text-[#171c27] hover:text-[#ff751f]">
                  {row.name}
                </Link>
                <p className="truncate text-[12px] text-[#667085]">{row.domain}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[13px] font-semibold text-[#171c27] sm:text-[14px]">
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

function Chart({
  title,
  note,
  days,
  max,
  color,
  valueOf,
}: {
  title: string;
  note: string;
  days: Array<{ day: string; label: string }>;
  max: number;
  color: string;
  valueOf: (day: { day: string; label: string }) => { amount: number; title: string };
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#e6e0d8] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-[#171c27] sm:text-[16px]">{title}</h2>
        <p className="text-[12px] text-[#667085]">{note}</p>
      </div>
      <div className="mt-4 flex h-28 items-end gap-1 sm:h-36 sm:gap-1.5">
        {days.map((day) => {
          const point = valueOf(day);
          return (
            <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <div
                className={`w-full rounded-t ${color}`}
                style={{ height: `${Math.max(6, (point.amount / max) * 100)}%` }}
                title={point.title}
              />
              <span className="hidden text-[10px] text-[#98a2b3] min-[480px]:block">{day.day.slice(8)}</span>
            </div>
          );
        })}
      </div>
    </div>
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
      <div className="space-y-4 sm:space-y-5">
        {data.visits.unavailable ? (
          <p className="rounded-2xl border border-[#f3d2b3] bg-[#fff6f0] px-4 py-3 text-[13px] leading-5 text-[#9a3412] sm:text-[14px]">
            Visit tracking is unavailable until the shop visits table is in place. Sales, earnings, stores, and users still show.
          </p>
        ) : null}
        {data.earnings.paidOrdersWithoutLedger ? (
          <p className="rounded-2xl border border-[#e6e0d8] bg-white px-4 py-3 text-[13px] leading-5 text-[#667085] sm:text-[14px]">
            {data.earnings.paidOrdersWithoutLedger} paid{" "}
            {data.earnings.paidOrdersWithoutLedger === 1 ? "order has" : "orders have"} no payout-ledger row. Those sales are included in
            Yangaa earnings as an estimate: 4% of the amount paid, after the Bachs card fee.
          </p>
        ) : null}

        <section className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 2xl:grid-cols-4">
          <Metric
            label="Total sales on Yangaa"
            value={data.orders.salesLabel}
            hint={`Paid orders only · ${data.orders.salesTodayLabel} today · ${data.orders.salesWeekLabel} this week`}
          />
          <Metric
            label="Yangaa earnings"
            value={data.earnings.totalLabel}
            hint={`After Bachs fees · ${data.earnings.weekLabel} this week`}
          />
          <Metric
            label="Merchant share"
            value={data.earnings.merchantShareLabel}
            hint={`${data.earnings.availablePayoutsLabel} available · ${data.earnings.pendingPayoutsLabel} pending`}
          />
          <Metric label="Paid orders" value={data.orders.paid} hint={`${data.orders.total} orders · ${data.orders.pending} pending`} />
          <Metric label="Bachs fees" value={data.earnings.bachsFeesLabel} hint="Card rate, 2% of the charge, capped at ₦2,000" />
        </section>

        <section className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 2xl:grid-cols-4">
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
          <Chart
            title="Sales over 14 days"
            note={`${data.orders.salesMonthLabel} this month`}
            days={data.salesTrend}
            max={maxSales}
            color="bg-[#171c27]"
            valueOf={(day) => {
              const row = data.salesTrend.find((item) => item.day === day.day);
              return { amount: row?.sales ?? 0, title: `${day.label}: ${row?.salesLabel ?? "₦0"}` };
            }}
          />
          <Chart
            title="Visits over 14 days"
            note={`${data.visits.week} this week`}
            days={data.visitTrend}
            max={maxVisits}
            color="bg-[#ff751f]"
            valueOf={(day) => {
              const row = data.visitTrend.find((item) => item.day === day.day);
              return { amount: row?.count ?? 0, title: `${day.label}: ${row?.count ?? 0}` };
            }}
          />
        </section>

        <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <RankTable title="Best stores by sales" rows={data.bestBySales} metric="sales" />
          <RankTable title="Best stores by Yangaa earnings" rows={data.bestByEarnings} metric="earnings" />
          <RankTable title="Best stores by visits" rows={data.bestByVisits} metric="visits" />
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
          <div className="flex flex-col gap-3 border-b border-[#f2eee8] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[#171c27] sm:text-[16px]">Stores</h2>
              <p className="text-[12px] text-[#667085]">Open a store record or the live storefront</p>
            </div>
            <div className="flex w-full items-center gap-2 sm:max-w-md">
              <SearchField value={query} onChange={setQuery} placeholder="Search stores" />
              <Link href="/admin/stores" className="shrink-0 text-[13px] font-medium text-[#ff751f]">
                View all
              </Link>
            </div>
          </div>
          <div className="divide-y divide-[#f2eee8] xl:hidden">
            {stores.map((store) => (
              <article key={store.id} className="space-y-3 px-4 py-4">
                <div className="flex items-start gap-3">
                  <Avatar name={store.name} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/stores/${store.id}`} className="block truncate font-medium text-[#171c27]">
                      {store.name}
                    </Link>
                    <p className="truncate text-[12px] text-[#667085]">{store.email}</p>
                  </div>
                  <PlanBadge plan={store.plan} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-[12px] text-[#667085]">
                  <p>
                    Visits
                    <span className="mt-0.5 block text-[14px] font-medium text-[#171c27]">{store.visits}</span>
                  </p>
                  <p>
                    Sales
                    <span className="mt-0.5 block text-[14px] font-medium text-[#171c27]">{store.salesLabel}</span>
                  </p>
                  <p>
                    Yangaa
                    <span className="mt-0.5 block text-[14px] font-medium text-[#171c27]">{store.earningsLabel}</span>
                  </p>
                </div>
                <a href={store.href} target="_blank" rel="noopener noreferrer" className="inline-flex text-[13px] font-medium text-[#ff751f]">
                  Open store
                </a>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto xl:block">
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
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={store.name} />
                        <div className="min-w-0">
                          <Link href={`/admin/stores/${store.id}`} className="block truncate font-medium text-[#171c27] hover:text-[#ff751f]">
                            {store.name}
                          </Link>
                          <p className="truncate text-[12px] text-[#667085]">{store.email}</p>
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

        <section className="grid gap-3 2xl:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-[#f2eee8] px-4 py-4 sm:px-5">
              <h2 className="text-[15px] font-semibold text-[#171c27] sm:text-[16px]">Recent orders</h2>
              <Link href="/admin/orders" className="shrink-0 text-[13px] font-medium text-[#ff751f]">
                View all
              </Link>
            </div>
            <div className="divide-y divide-[#f2eee8] xl:hidden">
              {data.recentOrders.map((order) => (
                <article key={order.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-[#171c27]">{order.name}</p>
                    <p className="truncate text-[12px] text-[#667085]">{order.email || "Guest"}</p>
                    <Link href={`/admin/stores/${order.shopId}`} className="mt-1 block truncate text-[12px] text-[#667085]">
                      {order.shopName}
                    </Link>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[14px] font-medium text-[#171c27]">{order.totalLabel}</p>
                    <div className="mt-1">
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full table-fixed text-left text-[14px]">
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
                        <p className="max-w-[220px] truncate text-[12px] text-[#667085]">{order.email || "Guest"}</p>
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
            <div className="flex items-center justify-between gap-3 border-b border-[#f2eee8] px-4 py-4 sm:px-5">
              <h2 className="text-[15px] font-semibold text-[#171c27] sm:text-[16px]">Recent merchants</h2>
              <Link href="/admin/merchants" className="shrink-0 text-[13px] font-medium text-[#ff751f]">
                View all
              </Link>
            </div>
            <div className="divide-y divide-[#f2eee8] xl:hidden">
              {data.merchants.map((merchant) => (
                <article key={merchant.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={merchant.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#171c27]">{merchant.name}</p>
                    <p className="truncate text-[12px] text-[#667085]">{merchant.email}</p>
                  </div>
                  <div className="shrink-0 text-right text-[12px] text-[#667085]">
                    <p className="text-[14px] font-medium text-[#171c27]">{merchant.stores}</p>
                    <p>{merchant.joinedLabel}</p>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full table-fixed text-left text-[14px]">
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
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={merchant.name} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#171c27]">{merchant.name}</p>
                            <p className="truncate text-[12px] text-[#667085]">{merchant.email}</p>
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
