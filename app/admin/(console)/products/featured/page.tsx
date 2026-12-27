"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Featured Products"
      subtitle="Featured products will show before all other products on your store home page. Drag and drop products in the order you want them to appear."
      resource="products"
      createHref="/admin/products/new"
      createLabel="Add Product"
      searchPlaceholder="Search Product Name"
      emptyTitle="No featured products yet"
      emptyDescription="Enter the name of the product you want to add to your store's featured section."
      columns={[
        { key: "title", label: "Product Name" },
        { key: "status", label: "Status", type: "badge" },
      ]}
      rowHref={(row) => `/admin/products/${row.id}`}
      match={(row) => Array.isArray(row.tags) && row.tags.map(String).some((tag) => tag.toLowerCase() === "featured")}
    />
  );
}
