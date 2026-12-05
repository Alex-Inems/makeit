"use client";

import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { ProductCard } from "@/components/storefront/chrome";
import { storeFetch } from "@/lib/storefront/client";

export default function SearchPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-20 text-sm text-muted">Loading…</main>}>
      <SearchBody />
    </Suspense>
  );
}

function SearchBody() {
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const [products, setProducts] = useState<
    Array<{
      handle: string;
      title: string;
      product_variants?: Array<{ price: number; compare_at_price: number | null }>;
      product_media?: Array<{ src?: string | null; alt?: string | null }>;
    }>
  >([]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const res = await storeFetch(`/api/shop/catalog?q=${encodeURIComponent(q)}`, undefined, pathname);
    const json = await res.json();
    setProducts(json.products ?? []);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl font-semibold">Search</h1>
      <form onSubmit={onSubmit} className="mt-6 flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} className="h-11 flex-1 rounded-lg border border-line px-3" placeholder="Search products" />
        <button className="h-11 rounded-lg bg-accent px-4 text-sm text-white">Search</button>
      </form>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard key={product.handle} product={product} />
        ))}
      </div>
    </main>
  );
}
