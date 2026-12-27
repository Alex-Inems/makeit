"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [storefront, setStorefront] = useState(true);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    if (!title) {
      setSaving(false);
      setError("Product Category Name");
      return;
    }
    const res = await fetch("/api/shop/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        body_html: String(form.get("body_html") || ""),
        collection_type: "custom",
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save category");
      return;
    }
    router.push("/dashboard/collections");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="mb-2 text-[13px] text-[#667085]">
        <Link href="/dashboard/products">Products</Link>
        {" > "}
        <Link href="/dashboard/collections">Product Categories</Link>
        {" > "}
        Add Product Category
      </p>
      <h1 className="mb-5 text-[28px] font-semibold tracking-tight text-[#1d2433]">Add Product Category</h1>
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <section className="mb-4 space-y-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">Create Category</h2>
        <label className="block text-[14px] font-medium">
          Product Category Name*
          <input name="title" required placeholder="Ebooks, Courses, Tutorials, Cosmetics" className="mt-1.5 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
        </label>
        <label className="block text-[14px] font-medium">
          Description
          <textarea name="body_html" placeholder="Description text goes here" className="mt-1.5 min-h-32 w-full rounded-xl border border-[#ece7f2] px-3 py-2" />
        </label>
      </section>
      <section className="mb-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[18px] font-semibold">Visibility</h2>
        <label className="flex items-start justify-between gap-3 text-[14px]">
          <span>
            Show on storefront
            <span className="block text-[13px] text-[#667085]">Off hides it and its products. Nothing is deleted.</span>
          </span>
          <input type="checkbox" checked={storefront} onChange={(event) => setStorefront(event.target.checked)} />
        </label>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="checkbox" />
          Only show between dates
        </label>
      </section>
      <button type="submit" disabled={saving} className="h-11 rounded-full bg-[#ff751f] px-5 text-[14px] font-semibold text-white">
        {saving ? "Saving…" : "Create Category"}
      </button>
    </form>
  );
}
