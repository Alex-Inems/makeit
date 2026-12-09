"use client";

import { useEffect, useState } from "react";
import { ResourceIndex } from "@/components/admin/resource-index";

export default function ProductsPage() {
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setAdded(new URLSearchParams(window.location.search).get("added") === "1");
  }, []);

  return (
    <>
      {added ? <p className="mb-3 rounded-xl bg-[#f3e6d2] px-3 py-2 text-[13px] text-[#6a4f2a]">Saved. It is in your shop.</p> : null}
      <ResourceIndex
        title="Products"
        subtitle="Tap an item to change it."
        endpoint="/api/shop/products"
        createHref="/admin/products/new"
        createLabel="Add product"
        columns={[
          { key: "title", label: "Product" },
          { key: "status", label: "Status", type: "badge" },
        ]}
        rowHref={(row) => `/admin/products/${row.id}`}
        tabs={[
          { id: "All", label: "All" },
          { id: "active", label: "In shop" },
          { id: "draft", label: "Hidden" },
        ]}
        emptyTitle="Nothing to sell yet"
        emptyDescription="Add a name, a photo, and a price. One save puts it in your shop."
      />
    </>
  );
}
