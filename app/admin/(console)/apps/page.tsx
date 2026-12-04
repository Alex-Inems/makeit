"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Apps"
      resource="apps"
      
      
      columns={[{"key":"title","label":"App"},{"key":"embedded","label":"Embedded"},{"key":"api_key","label":"API key"}]}
      
      
    />
  );
}
