"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Automations"
      resource="automations"
      createHref="/dashboard/marketing/automations/new"
      createLabel="Create automation"
      columns={[{"key":"name","label":"Automation"},{"key":"trigger","label":"Trigger"},{"key":"enabled","label":"Enabled"}]}
      
      
    />
  );
}
