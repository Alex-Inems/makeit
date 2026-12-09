"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Delivery"
      subtitle="Where you send orders, and what you charge."
      resource="shipping_zones"
      columns={[
        { key: "name", label: "Area" },
        { key: "shipping_rates", label: "Prices", type: "count" },
      ]}
      emptyTitle="Delivery is ready"
      emptyDescription="Nigeria is already set as your delivery area. You can add more later."
      tabs={[]}
    />
  );
}
