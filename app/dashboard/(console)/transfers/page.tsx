"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Transfers"
      resource="transfers"
      createHref="/dashboard/transfers/new"
      createLabel="Create transfer"
      columns={[{"key":"name","label":"Transfer"},{"key":"status","label":"Status","type":"badge"},{"key":"created_at","label":"Date","type":"date"}]}
      
      
    />
  );
}
