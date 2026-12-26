"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Variation assets"
      subtitle="Sizes, colors, and other options on your products."
      resource="variants"
      columns={[
        { key: "products.title", label: "Product" },
        { key: "title", label: "Variation" },
        { key: "sku", label: "SKU" },
        { key: "price", label: "Price", type: "money" },
      ]}
      rowHref={(row) => `/admin/products/${row.product_id}`}
      emptyTitle="No variations yet"
      emptyDescription="Add a product with options and they will list here."
    />
  );
}
