"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { displayDomain } from "@/lib/brand";
import { readJson } from "@/lib/http/json";
import { storefrontPath } from "@/lib/shop/url";

type ShopRow = {
  id: string;
  name: string;
  myshopify_domain: string;
  plan: string;
  city: string | null;
  currency: string;
};

export default function StoresPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-5 py-10 text-[13px] text-muted">Loading stores…</main>}>
      <StoresList />
    </Suspense>
  );
}

function StoresList() {
  const router = useRouter();
  const [shops, setShops] = useState<ShopRow[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/shops")
      .then((res) => readJson(res, { shops: [] as ShopRow[], currentId: null as string | null, error: "" }))
      .then((json) => {
        setShops(json.shops ?? []);
        setCurrentId(json.currentId ?? null);
        setError(json.error || "");
      })
      .catch(() => undefined);
  }, []);

  async function openShop(id: string) {
    await fetch("/api/shop/shops", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    router.push("/admin");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-semibold">Stores</h1>
          <p className="mt-1 text-[13px] text-muted">Stores on this account. Each business has its own products, orders, and customers.</p>
        </div>
        <Link href="/stores/new" className="p-btn p-btn-primary">
          Add store
        </Link>
      </div>
      {error ? <p className="mb-4 text-[13px] text-danger">{error}</p> : null}
      <ul className="space-y-2">
        {shops.map((shop) => (
          <li key={shop.id} className="p-card flex items-center gap-4 px-4 py-4">
            <button type="button" onClick={() => void openShop(shop.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-ink text-[13px] font-semibold text-cream">
                {shop.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold">{shop.name}</span>
                  {shop.id === currentId ? <span className="p-badge bg-[#f3e6d2] text-[#6a4f2a]">Current</span> : null}
                </span>
                <span className="mt-0.5 block truncate text-[12px] text-muted">
                  {displayDomain(shop.myshopify_domain)}
                  {shop.city ? ` · ${shop.city}` : ""} · {shop.plan}
                </span>
              </span>
            </button>
            <Link href={storefrontPath(shop)} className="p-btn p-btn-secondary shrink-0" target="_blank" rel="noreferrer">
              View website
            </Link>
            <button type="button" onClick={() => void openShop(shop.id)} className="p-btn p-btn-primary shrink-0">
              Open
            </button>
          </li>
        ))}
      </ul>
      {shops.length === 0 && !error ? (
        <div className="p-card px-6 py-14 text-center">
          <p className="text-[14px] font-semibold">No stores yet</p>
          <p className="mt-1 text-[13px] text-muted">Create a store for each business you want to run on MAKEIT.</p>
          <Link href="/stores/new" className="p-btn p-btn-primary mt-4">
            Create store
          </Link>
        </div>
      ) : null}
    </main>
  );
}
