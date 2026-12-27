"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Drafts"
      resource="draft_orders"
      createHref="/dashboard/orders/drafts/new"
      createLabel="Create order"
      columns={[{"key":"name","label":"Draft"},{"key":"email","label":"Customer"},{"key":"total_price","label":"Total","type":"money"},{"key":"status","label":"Status","type":"badge"},{"key":"created_at","label":"Date","type":"date"}]}
      
      
    />
  );
}
