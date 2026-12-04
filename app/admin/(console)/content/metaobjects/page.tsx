"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Metaobjects"
      resource="metaobject_definitions"
      
      
      columns={[{"key":"name","label":"Definition"},{"key":"type","label":"Type"}]}
      
      
    />
  );
}
