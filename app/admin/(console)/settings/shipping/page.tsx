"use client";
import { ResourceIndex } from "@/components/admin/resource-index";
export default function Page() {
  return (
    <ResourceIndex
      title="Shipping and delivery"
      resource="shipping_zones"
      columns={[
        { key: "name", label: "Zone" },
        { key: "shipping_rates", label: "Rates", type: "count" },
      ]}
    />
  );
}
