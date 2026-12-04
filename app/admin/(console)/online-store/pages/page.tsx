"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Pages"
      resource="pages"
      createHref="/admin/online-store/pages/new"
      createLabel="Add page"
      columns={[{"key":"title","label":"Title"},{"key":"handle","label":"Handle"},{"key":"published_at","label":"Visibility","type":"date"}]}
      
      
    />
  );
}
