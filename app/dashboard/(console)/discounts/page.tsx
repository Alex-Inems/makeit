"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Coupons & Discounts"
      resource="discounts"
      createHref="/dashboard/discounts/new"
      createLabel="Create discount"
      searchPlaceholder="Search:"
      columns={[{"key":"title","label":"Discount"},{"key":"value_type","label":"Type"},{"key":"value","label":"Value"},{"key":"starts_at","label":"Starts","type":"date"}]}
      
      
    />
  );
}
