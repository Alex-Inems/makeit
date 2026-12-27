"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Markets"
      resource="markets"
      createHref="/dashboard/markets/new"
      createLabel="Add market"
      columns={[{"key":"name","label":"Market"},{"key":"currency","label":"Currency"},{"key":"status","label":"Status","type":"badge"},{"key":"primary_market","label":"Primary"}]}
      
      
    />
  );
}
