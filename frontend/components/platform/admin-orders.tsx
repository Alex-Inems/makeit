"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/platform/admin-shell";
import { StatusBadge } from "@/components/platform/admin-ui";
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#667085]">{orders.length} shown</p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search orders"
          className="h-10 w-full max-w-xs rounded-full border border-[#e6e0d8] bg-white px-3 text-[14px] outline-none focus:border-[#ff751f]"
        />
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
        <div className="overflow-x-auto">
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
