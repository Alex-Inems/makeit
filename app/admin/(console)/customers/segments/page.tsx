"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Segments"
      resource="customer_segments"
      
      
      columns={[{"key":"name","label":"Segment"},{"key":"query","label":"Query"},{"key":"created_at","label":"Created","type":"date"}]}
      
      
    />
  );
}
