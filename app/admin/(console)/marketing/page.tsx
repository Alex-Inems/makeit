"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Campaigns"
      resource="marketing_campaigns"
      createHref="/admin/marketing/new"
      createLabel="Create campaign"
      columns={[{"key":"name","label":"Campaign"},{"key":"channel","label":"Channel"},{"key":"status","label":"Status","type":"badge"},{"key":"budget","label":"Budget","type":"money"}]}
      
      
    />
  );
}
