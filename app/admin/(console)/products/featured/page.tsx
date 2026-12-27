"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Featured Products"
      description="Featured products will show before all other products on your store home page. Drag and Drop products in the desired position/order that you want them to appear on your store home page."
      endpoint="/api/shop/products"
      searchPlaceholder="Search products to add..."
      emptyText="No featured products yet. Search above to add some."
      toolbar={false}
      columns={[
        { key: "title", label: "Product" },
        { key: "status", label: "Status" },
      ]}
      rowHref={(row) => `/admin/products/${row.id}`}
      match={(row) => Array.isArray(row.tags) && row.tags.map(String).some((tag) => tag.toLowerCase() === "featured")}
    />
  );
}
