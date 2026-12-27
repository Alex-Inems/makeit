"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SearchIcon } from "@/components/admin/icons";

type ProductRow = {
  id: string;
  title: string;
  status?: string;
  product_type?: string;
  tags?: string[];
};

function isFeatured(row: ProductRow) {
  return (row.tags || []).some((tag) => String(tag).toLowerCase() === "featured");
}

export default function FeaturedProductsPage() {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  async function load() {
    const res = await fetch("/api/shop/products", { credentials: "same-origin", cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Could not load products");
      return;
    }
    setRows(Array.isArray(json.rows) ? json.rows : []);
    setError("");
  }

  useEffect(() => {
    void load();
  }, []);

  const query = q.trim().toLowerCase();
  const visible = useMemo(() => {
    if (!query) return rows;
    return rows.filter((row) =>
      [row.title, row.product_type, row.status].some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [rows, query]);
  const featured = visible.filter(isFeatured);
  const available = visible.filter((row) => !isFeatured(row));

  async function setFeatured(row: ProductRow, featuredOn: boolean) {
    setBusyId(row.id);
    setError("");
    const tags = (row.tags || []).map(String).filter((tag) => tag.toLowerCase() !== "featured");
    if (featuredOn) tags.push("featured");
    try {
      const res = await fetch(`/api/shop/products/${row.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Could not update featured products");
        return;
      }
      setRows((current) => current.map((item) => (item.id === row.id ? { ...item, tags } : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update featured products");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div>
      <h1 className="flex items-center gap-3 text-[28px] font-semibold tracking-tight text-[#1d2433]">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fff1e8] text-[22px] text-[#c4320a]">★</span>
        Featured Products
      </h1>
      <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-[#344054]">
        Featured products show before other products on your store home page. Search your catalog and tap Feature to add one.
      </p>

      <div className="relative mt-5">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#667085]" />
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search products to feature..."
          aria-label="Search products to feature"
          className="h-12 w-full rounded-xl border border-[#ece7f2] bg-white pr-3 pl-9 text-[16px] text-[#1d2433] outline-none placeholder:text-[#667085] focus:border-[#ff751f]"
        />
      </div>

      {error ? <p className="mt-3 text-[14px] text-danger">{error}</p> : null}

      <section className="mt-5 overflow-hidden rounded-2xl border border-[#ece7f2] bg-white">
        <div className="border-b border-[#ece7f2] bg-[#fff7ed] px-4 py-3">
          <h2 className="text-[16px] font-semibold text-[#c4320a]">Featured now</h2>
        </div>
        {featured.length === 0 ? (
          <p className="px-4 py-8 text-center text-[15px] text-[#344054]">
            {query ? "No featured products match that search." : "No featured products yet. Pick one from the list below."}
          </p>
        ) : (
          <ul>
            {featured.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 border-t border-[#f2f4f7] px-4 py-3 first:border-t-0">
                <div className="min-w-0">
                  <Link href={`/dashboard/products/${row.id}`} className="block truncate text-[15px] font-semibold text-[#1d2433]">
                    {row.title}
                  </Link>
                  <p className="text-[13px] text-[#344054]">{row.product_type || "Product"} · {row.status || "draft"}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => void setFeatured(row, false)}
                  className="h-10 shrink-0 rounded-full border border-[#ece7f2] px-4 text-[14px] font-semibold text-[#1d2433]"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-4 overflow-hidden rounded-2xl border border-[#ece7f2] bg-white">
        <div className="border-b border-[#ece7f2] bg-[#ecfdf3] px-4 py-3">
          <h2 className="text-[16px] font-semibold text-[#027a48]">Available to feature</h2>
        </div>
        {available.length === 0 ? (
          <p className="px-4 py-8 text-center text-[15px] text-[#344054]">
            {rows.length === 0
              ? "Add a product first, then feature it here."
              : query
                ? "No products match that search."
                : "Every product is already featured."}
          </p>
        ) : (
          <ul>
            {available.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 border-t border-[#f2f4f7] px-4 py-3 first:border-t-0">
                <div className="min-w-0">
                  <Link href={`/dashboard/products/${row.id}`} className="block truncate text-[15px] font-semibold text-[#1d2433]">
                    {row.title}
                  </Link>
                  <p className="text-[13px] text-[#344054]">{row.product_type || "Product"} · {row.status || "draft"}</p>
                </div>
                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => void setFeatured(row, true)}
                  className="h-10 shrink-0 rounded-full bg-[#ff751f] px-4 text-[14px] font-semibold text-white"
                >
                  Feature
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
