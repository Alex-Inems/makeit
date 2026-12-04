"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function OrdersPage() {
  return (
    <ResourceIndex
      title="Orders"
      resource="orders"
      createHref="/admin/orders/drafts"
      createLabel="Create order"
      columns={[
        { key: "name", label: "Order" },
        { key: "email", label: "Customer" },
        { key: "total_price", label: "Total", type: "money" },
        { key: "financial_status", label: "Payment", type: "badge" },
        { key: "fulfillment_status", label: "Fulfillment", type: "badge" },
        { key: "created_at", label: "Date", type: "date" },
      ]}
      rowHref={(row) => `/admin/orders/${row.id}`}
      tabs={["All", "Unfulfilled", "Unpaid", "Open", "Closed"]}
      emptyTitle="Your orders will show here"
      emptyDescription="Payment, fulfillment, and every order placed on this store."
    />
  );
}
