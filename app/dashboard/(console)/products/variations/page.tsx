"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Product Variation Assets"
      description="When using product variations on your store, it can be helpful to show more details of each variation. E.g showing a size chart under the options for size, or showing the color breakdown under the options for color. With this update, you can upload an image that will be shown under product variables on the store page. Helps the customer better select the options."
      resource="variants"
      createHref="/dashboard/products/variations/new"
      createLabel="Create Variation Asset"
      searchPlaceholder="Search..."
      emptyText="No variation assets yet."
      columns={[
        { key: "title", label: "Asset Name" },
        { key: "products.title", label: "Product" },
      ]}
      rowHref={(row) => `/dashboard/products/${row.product_id}`}
    />
  );
}
