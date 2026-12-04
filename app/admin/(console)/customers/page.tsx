"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function CustomersPage() {
  return (
    <ResourceIndex
      title="Customers"
      resource="customers"
      createHref="/admin/customers/new"
      createLabel="Add customer"
      columns={[
        { key: "first_name", label: "First name" },
        { key: "last_name", label: "Last name" },
        { key: "email", label: "Email" },
        { key: "orders_count", label: "Orders" },
        { key: "total_spent", label: "Amount spent", type: "money" },
        { key: "state", label: "Status", type: "badge" },
      ]}
      rowHref={(row) => `/admin/customers/${row.id}`}
    />
  );
}
