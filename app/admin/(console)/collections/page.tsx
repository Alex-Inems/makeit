"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Collections"
      resource="collections"
      createHref="/admin/collections/new"
      createLabel="Create collection"
      columns={[{"key":"title","label":"Title"},{"key":"collection_type","label":"Type"},{"key":"collection_products","label":"Products","type":"count"},{"key":"updated_at","label":"Updated","type":"date"}]}
      
      
    />
  );
}
