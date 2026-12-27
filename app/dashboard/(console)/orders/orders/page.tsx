"use client";

import { useEffect, useMemo, useState } from "react";
import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  const [tab, setTab] = useState<"all" | "pending" | "transit" | "delivered">("all");
  const [counts, setCounts] = useState({ all: 0, pending: 0, transit: 0, delivered: 0 });

  useEffect(() => {
    void fetch("/api/shop/resources?type=orders")
      .then((res) => res.json())
      .then((json) => {
        const rows = Array.isArray(json.rows) ? json.rows : [];
        setCounts({
          all: rows.length,
          pending: rows.filter((row: { fulfillment_status?: string }) => row.fulfillment_status !== "fulfilled").length,
          transit: rows.filter((row: { fulfillment_status?: string }) => row.fulfillment_status === "partial").length,
          delivered: rows.filter((row: { fulfillment_status?: string }) => row.fulfillment_status === "fulfilled").length,
        });
      })
      .catch(() => undefined);
  }, []);

  const match = useMemo(
    () => (row: Record<string, unknown>) => {
      const status = String(row.fulfillment_status || "");
      if (tab === "pending") return status !== "fulfilled";
      if (tab === "transit") return status === "partial";
      if (tab === "delivered") return status === "fulfilled";
      return true;
    },
    [tab],
  );

  return (
    <SelarIndex
      title="Orders"
      resource="orders"
      searchPlaceholder="Search by reference, customer, email or address..."
      emptyText="No orders match these filters."
      match={match}
      stats={[
        { label: "All Orders", value: counts.all, active: tab === "all", onClick: () => setTab("all") },
        { label: "Pending Orders", value: counts.pending, active: tab === "pending", onClick: () => setTab("pending") },
        { label: "Orders in Transit", value: counts.transit, active: tab === "transit", onClick: () => setTab("transit") },
        { label: "Delivered Orders", value: counts.delivered, active: tab === "delivered", onClick: () => setTab("delivered") },
      ]}
      columns={[
        { key: "name", label: "Reference" },
        { key: "email", label: "Customer" },
        { key: "fulfillment_status", label: "Status", type: "badge" },
        { key: "created_at", label: "Date", type: "date" },
        { key: "total_price", label: "Total", type: "money" },
      ]}
      rowHref={(row) => `/dashboard/orders/${row.id}`}
    />
  );
}
