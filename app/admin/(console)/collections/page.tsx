"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Product Categories"
      resource="collections"
      createHref="/admin/collections/new"
      createLabel="Create Category"
      searchPlaceholder="Search..."
      emptyText="No product categories yet."
      match={(row) => row.collection_type !== "product_group"}
      columns={[
        { key: "title", label: "Category Name" },
        { key: "body_html", label: "Description" },
        { key: "collection_products", label: "Products", type: "count" },
      ]}
      rowHref={(row) => `/admin/collections/${row.id}`}
    />
  );
}
