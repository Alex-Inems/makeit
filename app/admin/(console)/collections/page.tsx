"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Categories"
      resource="collections"
      createHref="/admin/collections/new"
      createLabel="Add category"
      rowHref={(row) => `/admin/collections/${row.id}`}
      columns={[
        { key: "title", label: "Name" },
        { key: "collection_products", label: "Products", type: "count" },
        { key: "updated_at", label: "Updated", type: "date" },
      ]}
    />
  );
}
