"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function CustomersPage() {
  return (
    <ResourceIndex
      title="Customers"
      subtitle="People who have bought from your store."
      resource="customers"
      searchPlaceholder="Search:"
      columns={[
        { key: "first_name", label: "Customer" },
        { key: "email", label: "Customer Contact" },
        { key: "orders_count", label: "Orders" },
        { key: "total_spent", label: "Spent", type: "money" },
      ]}
      rowHref={(row) => `/dashboard/customers/${row.id}`}
      tabs={[]}
      emptyTitle="You don’t have any customers yet"
      emptyDescription="Customers appear here after they place an order."
    />
  );
}
