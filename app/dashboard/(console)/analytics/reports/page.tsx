"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Reports"
      resource="reports"
      
      
      columns={[{"key":"name","label":"Report"},{"key":"category","label":"Category"}]}
      
      
    />
  );
}
