"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Approval Requests"
      titleCount={0}
      resource="orders"
      searchPlaceholder="Search by customer, product, reference…"
      emptyText="No approval requests match these filters."
      match={() => false}
      stats={[
        { label: "Pending Requests", value: 0 },
        { label: "Approved and paid", value: 0 },
        { label: "Approved, but payment pending", value: 0 },
        { label: "Rejected", value: 0 },
      ]}
      columns={[
        { key: "name", label: "Product" },
        { key: "email", label: "Customer" },
        { key: "status", label: "Status", type: "badge" },
        { key: "created_at", label: "Request Date", type: "date" },
        { key: "total_price", label: "Amount", type: "money" },
        { key: "financial_status", label: "Payments", type: "badge" },
      ]}
    />
  );
}
