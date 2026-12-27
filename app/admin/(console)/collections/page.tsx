"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Product Categories"
      resource="collections"
      createHref="/admin/collections/new"
      createLabel="Create Category"
      searchPlaceholder="Search:"
      rowHref={(row) => `/admin/collections/${row.id}`}
      columns={[
        { key: "title", label: "Category Name" },
        { key: "collection_products", label: "Products", type: "count" },
        { key: "updated_at", label: "Updated", type: "date" },
      ]}
      emptyTitle="No categories yet"
      emptyDescription="Create a category to group products on your store."
    />
  );
}
