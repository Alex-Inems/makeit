"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Abandoned checkouts"
      resource="checkouts"
      
      
      columns={[{"key":"email","label":"Customer"},{"key":"total_price","label":"Total","type":"money"},{"key":"status","label":"Status","type":"badge"},{"key":"updated_at","label":"Last activity","type":"date"}]}
      
      
    />
  );
}
