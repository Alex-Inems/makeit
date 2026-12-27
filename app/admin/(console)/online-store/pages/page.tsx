"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Pages"
      subtitle="Create beautiful landing pages for anything!"
      resource="pages"
      createHref="/admin/online-store/pages/new"
      createLabel="Add page"
      searchPlaceholder="Search:"
      emptyTitle="No pages yet"
      emptyDescription="Create landing pages for products, portfolios, events, and more."
      columns={[{"key":"title","label":"Title"},{"key":"handle","label":"Handle"},{"key":"published_at","label":"Visibility","type":"date"}]}
      
      
    />
  );
}
