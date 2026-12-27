"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Abandoned Transactions"
      subtitle="Abandoned transactions happen when a customer entered their details to get one of your product(s) but didn't go all the way (they didn't complete the payment). This can happen because the customer was just 'testing', encountered an issue when paying, or it could just be cold feet. Sometimes customers just need a little extra push, so here are the details."
      resource="checkouts"
      searchPlaceholder="Search:"
      columns={[
        { key: "email", label: "Customer" },
        { key: "total_price", label: "Total Volume", type: "money" },
        { key: "status", label: "Status", type: "badge" },
        { key: "updated_at", label: "Last activity", type: "date" },
      ]}
      emptyTitle="No abandoned transactions"
      emptyDescription="When a customer starts checkout and does not complete payment, the details show here."
    />
  );
}
