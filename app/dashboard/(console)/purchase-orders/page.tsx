"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Purchase orders"
      resource="purchase_orders"
      createHref="/dashboard/purchase-orders/new"
      createLabel="Create purchase order"
      columns={[{"key":"name","label":"Purchase order"},{"key":"supplier","label":"Supplier"},{"key":"status","label":"Status","type":"badge"},{"key":"total_cost","label":"Total","type":"money"},{"key":"created_at","label":"Date","type":"date"}]}
      
      
    />
  );
}
