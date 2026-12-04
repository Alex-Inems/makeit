"use client";

import { ResourceIndex } from "@/components/admin/resource-index";

export default function ProductsPage() {
  return (
    <ResourceIndex
      title="Products"
      endpoint="/api/shop/products"
      createHref="/admin/products/new"
      createLabel="Add product"
      columns={[
        { key: "title", label: "Product" },
        { key: "status", label: "Status", type: "badge" },
        { key: "product_variants", label: "Inventory", type: "count" },
        { key: "product_type", label: "Type" },
        { key: "vendor", label: "Vendor" },
      ]}
      rowHref={(row) => `/admin/products/${row.id}`}
      tabs={["All", "Active", "Draft", "Archived"]}
      emptyTitle="Add your products"
      emptyDescription="Start by stocking your store with products your customers will love."
    />
  );
}
