"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function CustomersPage() {
  return (
    <ResourceIndex
      title="Customers"
      subtitle="People who have ordered from you."
      resource="customers"
      columns={[
        { key: "first_name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "orders_count", label: "Orders" },
        { key: "total_spent", label: "Spent", type: "money" },
      ]}
      rowHref={(row) => `/admin/customers/${row.id}`}
      tabs={[]}
      emptyTitle="No customers yet"
      emptyDescription="They show up here after they place an order."
    />
  );
}
