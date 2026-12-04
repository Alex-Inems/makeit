"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Files"
      resource="files"
      
      
      columns={[{"key":"filename","label":"File"},{"key":"mime_type","label":"Type"},{"key":"size_bytes","label":"Size"},{"key":"created_at","label":"Date","type":"date"}]}
      
      
    />
  );
}
