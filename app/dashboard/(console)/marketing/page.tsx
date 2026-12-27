"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Email Campaign"
      resource="marketing_campaigns"
      createHref="/dashboard/marketing/new"
      createLabel="Create campaign"
      searchPlaceholder="Search:"
      columns={[{"key":"name","label":"Campaign"},{"key":"channel","label":"Channel"},{"key":"status","label":"Status","type":"badge"},{"key":"budget","label":"Budget","type":"money"}]}
      
      
    />
  );
}
