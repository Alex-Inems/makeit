"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/platform/admin-shell";
import { SearchField, StatusBadge } from "@/components/platform/admin-ui";
import type { PlatformAnalytics } from "@/lib/platform/analytics";

export function AdminOrders({ data }: { data: PlatformAnalytics }) {
  const [query, setQuery] = useState("");
  const orders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.allOrders;
    return data.allOrders.filter((order) =>
      [order.name, order.shopName, order.email || "", order.status].some((value) => value.toLowerCase().includes(q)),
    );
  }, [data.allOrders, query]);

  return (
    <AdminShell title="Orders" subtitle={`${data.orders.total} orders · ${data.orders.paid} paid · ${data.orders.salesLabel} sales`}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#667085]">{orders.length} shown</p>
        <div className="w-full sm:max-w-xs">
          <SearchField value={query} onChange={setQuery} placeholder="Search orders" />
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
        <div className="divide-y divide-[#f2eee8] md:hidden">
          {orders.map((order) => (
            <article key={order.id} className="flex items-start justify-between gap-3 px-4 py-4">
              <div className="min-w-0">
                <p className="font-medium text-[#171c27]">{order.name}</p>
                <p className="break-all text-[12px] text-[#667085]">{order.email || "Guest"}</p>
                <Link href={`/admin/stores/${order.shopId}`} className="mt-1 block truncate text-[13px] text-[#171c27]">
                  {order.shopName}
                </Link>
                <p className="mt-1 text-[12px] text-[#667085]">{order.createdLabel}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-medium text-[#171c27]">{order.totalLabel}</p>
                <div className="mt-1">
                  <StatusBadge status={order.status} />
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full text-left text-[14px]">
            <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
              <tr>
                <th className="px-5 py-3 font-medium">Order</th>
                <th className="px-5 py-3 font-medium">Store</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Total</th>
                <th className="px-5 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t border-[#f2eee8] hover:bg-[#faf8f5]">
                  <td className="px-5 py-3">
                    <p className="font-medium text-[#171c27]">{order.name}</p>
                    <p className="max-w-[240px] truncate text-[12px] text-[#667085]">{order.email || "Guest"}</p>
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
                  <td className="px-5 py-3 text-[#667085]">{order.createdLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
