"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function OrdersPage() {
  return (
    <ResourceIndex
      title="Orders"
      subtitle="When someone buys, the order shows here."
      resource="orders"
      columns={[
        { key: "name", label: "Order" },
        { key: "email", label: "Customer" },
        { key: "total_price", label: "Total", type: "money" },
        { key: "financial_status", label: "Paid?", type: "badge" },
        { key: "fulfillment_status", label: "Packed?", type: "badge" },
      ]}
      rowHref={(row) => `/admin/orders/${row.id}`}
      tabs={[
        { id: "All", label: "All" },
        { id: "unfulfilled", label: "To pack" },
        { id: "pending", label: "Waiting to pay" },
      ]}
      emptyTitle="No orders yet"
      emptyDescription="Share your shop. Orders will land here when people buy."
    />
  );
}
