"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type ProductOption = { id: string; title: string };

export default function Page() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/products")
      .then((res) => res.json())
      .then((json) => {
        const rows = Array.isArray(json.rows) ? json.rows : [];
        setProducts(rows.map((row: { id: string; title: string }) => ({ id: row.id, title: row.title })));
      })
      .catch(() => undefined);
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    if (!title) {
      setError("Product Group Name");
      return;
    }
    if (!selected.length) {
      setError("Select Products");
      return;
    }
    setSaving(true);
    setError("");
    const res = await fetch("/api/shop/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        body_html: String(form.get("body_html") || ""),
        collection_type: "product_group",
        product_ids: selected,
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save product group");
      return;
    }
    router.push("/dashboard/product-groups");
    router.refresh();
  }

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="mb-2 text-[13px] text-[#667085]">
        <Link href="/dashboard/products">Products</Link>
        {" > "}
        <Link href="/dashboard/product-groups">Product Groups</Link>
        {" > "}
        Add Product Group
      </p>
      <h1 className="mb-5 text-[28px] font-semibold tracking-tight text-[#1d2433]">Add Product Group</h1>
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <section className="mb-4 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">Product Details</h2>
        <label className="block text-[14px] font-medium">
          Product Group Name*
          <input name="title" required placeholder="Ebooks, Courses, Tutorials, Cosmetics" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
        </label>
        <label className="block text-[14px] font-medium">
          Description
          <textarea name="body_html" placeholder="Description text goes here" className="mt-1.5 min-h-32 w-full rounded-xl border border-[#ece7f2] px-3 py-2" />
        </label>
        <div>
          <p className="text-[14px] font-medium">Select Products*</p>
          <div className="mt-2 max-h-72 space-y-1 overflow-y-auto rounded-xl border border-[#ece7f2] p-2">
            {products.length === 0 ? (
              <p className="px-2 py-3 text-[13px] text-[#667085]">Select products</p>
            ) : (
              products.map((product) => (
                <label key={product.id} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-[14px] hover:bg-[#faf8fb]">
                  <input type="checkbox" checked={selected.includes(product.id)} onChange={() => toggle(product.id)} />
                  <span className="truncate">{product.title}</span>
                </label>
              ))
            )}
          </div>
          <p className="mt-2 text-[13px] text-[#667085]">Event tickets and memberships have tiers. Open one in the list to pick only some.</p>
        </div>
      </section>
      <button type="submit" disabled={saving} className="h-11 rounded-full bg-[#ff751f] px-5 text-[14px] font-semibold text-white">
        {saving ? "Saving…" : "Create Product Group"}
      </button>
    </form>
  );
}
