"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Product Groups"
      description="Create product groups and apply discounts or settings across multiple products at once."
      resource="collections"
      createHref="/dashboard/product-groups/new"
      createLabel="Create Product Group"
      searchPlaceholder="Search..."
      emptyText="No product groups yet."
      match={(row) => row.collection_type === "product_group"}
      columns={[
        { key: "title", label: "Product Group Name" },
        { key: "body_html", label: "Description" },
        { key: "collection_products", label: "Products", type: "count" },
      ]}
      rowHref={(row) => `/dashboard/collections/${row.id}`}
    />
  );
}
