"use client";

import { useEffect, useMemo, useState } from "react";
import { SelarIndex } from "@/components/admin/selar-index";

export default function ProductsPage() {
  const [added, setAdded] = useState(false);
  const [publishNote, setPublishNote] = useState("");
  const [tab, setTab] = useState<"live" | "draft">("live");
  const [counts, setCounts] = useState({ live: 0, draft: 0 });

  useEffect(() => {
    setAdded(new URLSearchParams(window.location.search).get("added") === "1");
    void fetch("/api/shop/products")
      .then((res) => res.json())
      .then((json) => {
        const rows = Array.isArray(json.rows) ? json.rows : [];
        setCounts({
          live: rows.filter((row: { status?: string }) => row.status === "active").length,
          draft: rows.filter((row: { status?: string }) => row.status !== "active").length,
        });
      })
      .catch(() => undefined);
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

  const match = useMemo(
    () => (row: Record<string, unknown>) => (tab === "live" ? row.status === "active" : row.status !== "active"),
    [tab],
  );

  return (
    <>
      {added ? <p className="mb-3 rounded-xl bg-[#f3e6d2] px-3 py-2 text-[13px] text-[#6a4f2a]">Saved. It is in your shop.</p> : null}
      {publishNote ? <p className="mb-3 rounded-xl bg-[#e8f5e9] px-3 py-2 text-[13px] text-[#1b5e20]">{publishNote}</p> : null}
      <SelarIndex
        title="All Products"
        endpoint="/api/shop/products"
        createHref="/admin/products/new"
        createLabel="Add Product"
        searchPlaceholder="Search..."
        emptyText="No products match these filters."
        match={match}
        stats={[
          { label: "Live products", value: counts.live, active: tab === "live", onClick: () => setTab("live") },
          { label: "Draft products", value: counts.draft, active: tab === "draft", onClick: () => setTab("draft") },
        ]}
        columns={[
          { key: "title", label: "Product" },
          { key: "status", label: "Status", type: "badge" },
          { key: "product_type", label: "Type" },
          { key: "product_variants.0.price", label: "Price", type: "money" },
        ]}
        rowHref={(row) => `/admin/products/${row.id}`}
      />
    </>
  );
}
