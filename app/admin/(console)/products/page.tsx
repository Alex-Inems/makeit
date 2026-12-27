"use client";

import { useEffect, useState } from "react";
import { ResourceIndex } from "@/components/admin/resource-index";

export default function ProductsPage() {
  const [added, setAdded] = useState(false);
  const [publishNote, setPublishNote] = useState("");

  useEffect(() => {
    setAdded(new URLSearchParams(window.location.search).get("added") === "1");
    // Unhide drafts that already have photos (common when email verify blocked publish).
    void fetch("/api/shop/products/publish-ready", { method: "POST" })
      .then((res) => res.json())
      .then((json) => {
        if (json.published > 0) {
          setPublishNote(`${json.published} product${json.published === 1 ? "" : "s"} shown in your shop.`);
          window.setTimeout(() => window.location.reload(), 600);
        }
      })
      .catch(() => undefined);
  }, []);

  return (
    <>
      {added ? <p className="mb-3 rounded-xl bg-[#f3e6d2] px-3 py-2 text-[13px] text-[#6a4f2a]">Saved. It is in your shop.</p> : null}
      {publishNote ? <p className="mb-3 rounded-xl bg-[#e8f5e9] px-3 py-2 text-[13px] text-[#1b5e20]">{publishNote}</p> : null}
      <ResourceIndex
        title="Products"
        subtitle="Welcome to Yangaa, your simple e-commerce tool to sell your content."
        endpoint="/api/shop/products"
        createHref="/admin/products/new"
        createLabel="Add Product"
        searchPlaceholder="Search:"
        columns={[
          { key: "title", label: "Product Name" },
          { key: "product_type", label: "Type" },
          { key: "status", label: "Status", type: "badge" },
        ]}
        rowHref={(row) => `/admin/products/${row.id}`}
        tabs={[
          { id: "All", label: "All" },
          { id: "active", label: "In shop" },
          { id: "draft", label: "Hidden" },
        ]}
        emptyTitle="You don’t have any product yet"
        emptyDescription="Start by setting up your bank account details, then click Add Product."
      />
    </>
  );
}
