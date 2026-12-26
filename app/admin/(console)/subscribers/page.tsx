"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Subscribers"
      subtitle="People who asked for product and shop updates."
      resource="customers"
      columns={[
        { key: "email", label: "Email" },
        { key: "first_name", label: "Name" },
        { key: "created_at", label: "Joined", type: "date" },
      ]}
      rowHref={(row) => `/admin/customers/${row.id}`}
      emptyTitle="No subscribers yet"
      emptyDescription="When a shopper joins your newsletter, they show up here."
      match={(row) => row.accepts_marketing === true}
    />
  );
}
