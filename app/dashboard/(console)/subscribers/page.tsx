"use client";

import { useMemo, useState } from "react";
import { SelarIndex } from "@/components/admin/selar-index";

const STATS = [
  "All Subscriptions",
  "Active Subscriptions",
  "Auto-renewal Enabled Subscriptions",
  "Cancelled Subscriptions",
  "Expired Subscriptions",
] as const;

export default function Page() {
  const [tab, setTab] = useState<(typeof STATS)[number]>("All Subscriptions");
  const match = useMemo(() => {
    return (row: Record<string, unknown>) => {
      if (row.accepts_marketing !== true) return false;
      if (tab === "All Subscriptions") return true;
      return false;
    };
  }, [tab]);

  return (
    <SelarIndex
      title="All Subscriptions"
      resource="customers"
      searchPlaceholder="Search by customer, product, code…"
      emptyText="No subscriptions match these filters."
      match={match}
      stats={STATS.map((label) => ({
        label,
        value: 0,
        active: tab === label,
        onClick: () => setTab(label),
      }))}
      columns={[
        { key: "first_name", label: "Product" },
        { key: "state", label: "Status" },
        { key: "email", label: "Customer" },
        { key: "created_at", label: "Sub Start Date", type: "date" },
      ]}
      rowHref={(row) => `/dashboard/customers/${row.id}`}
    />
  );
}
