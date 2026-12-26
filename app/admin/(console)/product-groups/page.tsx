"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Product groups"
      subtitle="Sell a set of products together."
      resource="collections"
      createHref="/admin/collections/new"
      createLabel="Add group"
      columns={[
        { key: "title", label: "Group" },
        { key: "collection_products", label: "Products", type: "count" },
      ]}
      rowHref={(row) => `/admin/collections/${row.id}`}
      emptyTitle="No product groups yet"
      emptyDescription="A group is a collection of products you sell as a set."
    />
  );
}
