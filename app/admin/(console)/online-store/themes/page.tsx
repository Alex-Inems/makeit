"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Themes"
      resource="themes"
      
      
      columns={[{"key":"name","label":"Theme"},{"key":"role","label":"Role","type":"badge"},{"key":"created_at","label":"Added","type":"date"}]}
      
      
    />
  );
}
