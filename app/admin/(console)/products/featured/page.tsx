"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Featured products"
      subtitle="Products tagged featured show in this list."
      resource="products"
      createHref="/admin/products/new"
      createLabel="Add product"
      emptyTitle="No featured products yet"
      emptyDescription="Open a product and add the tag featured."
      columns={[
        { key: "title", label: "Product" },
        { key: "status", label: "Status", type: "badge" },
      ]}
      rowHref={(row) => `/admin/products/${row.id}`}
      match={(row) => Array.isArray(row.tags) && row.tags.map(String).some((tag) => tag.toLowerCase() === "featured")}
    />
  );
}
