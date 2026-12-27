"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function Page() {
  return (
    <ResourceIndex
      title="Product Variation Assets"
      subtitle="When using product variations on your store, it can be helpful to show more details of each variation. E.g showing a size chart under the options for size, or showing the color breakdown under the options for color."
      resource="variants"
      searchPlaceholder="Search:"
      columns={[
        { key: "title", label: "Asset Name" },
        { key: "products.title", label: "Product" },
        { key: "sku", label: "SKU" },
        { key: "price", label: "Price", type: "money" },
      ]}
      rowHref={(row) => `/admin/products/${row.product_id}`}
      emptyTitle="Looks like you don't have any asset yet"
      emptyDescription="Create a Variation Asset to show a size chart, color scheme, or extra detail under product options."
    />
  );
}
