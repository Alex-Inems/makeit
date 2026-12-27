"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Subscribers"
      subtitle="All Subscriptions from customers who asked for product and shop updates."
      resource="customers"
      searchPlaceholder="Search:"
      columns={[
        { key: "email", label: "Customer Email" },
        { key: "first_name", label: "Customer Fullname" },
        { key: "created_at", label: "Subscription start date", type: "date" },
      ]}
      rowHref={(row) => `/admin/customers/${row.id}`}
      emptyTitle="No subscribers yet"
      emptyDescription="When a shopper joins your newsletter, they show up here."
      match={(row) => row.accepts_marketing === true}
    />
  );
}
