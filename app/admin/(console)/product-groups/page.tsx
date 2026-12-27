"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Product Groups"
      subtitle="Create product groups and apply discounts or settings across multiple products at once."
      resource="collections"
      createHref="/admin/collections/new"
      createLabel="Create Product Group"
      searchPlaceholder="Search:"
      columns={[
        { key: "title", label: "Product Group Name" },
        { key: "collection_products", label: "Products", type: "count" },
      ]}
      rowHref={(row) => `/admin/collections/${row.id}`}
      emptyTitle="No product groups yet"
      emptyDescription="Create product groups and apply discounts or settings across multiple products at once."
    />
  );
}
