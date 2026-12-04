"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { storeFetch, storeHref } from "@/lib/storefront/client";

export default function CollectionsIndex() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-6xl px-4 py-20 text-sm text-muted">Loading…</main>}>
      <CollectionsBody />
    </Suspense>
  );
}

function CollectionsBody() {
  const pathname = usePathname();
  const [collections, setCollections] = useState<Array<{ handle: string; title: string }>>([]);
  useEffect(() => {
    void storeFetch("/api/shop/catalog", undefined, pathname)
      .then((res) => res.json())
      .then((json) => setCollections(json.collections ?? []));
  }, [pathname]);
  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-3xl font-semibold">Collections</h1>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {collections.map((c) => (
          <li key={c.handle}>
            <Link href={storeHref(`/collections/${c.handle}`, pathname)} className="block rounded-xl border border-line p-6 hover:border-accent">
              {c.title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
