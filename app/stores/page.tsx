"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { readJson } from "@/lib/http/json";
import { storefrontHost, storefrontPath } from "@/lib/shop/url";

type ShopRow = {
  id: string;
  name: string;
  shop_domain: string;
  plan: string;
  city: string | null;
  currency: string;
  sell_mode?: "digital" | "store";
};

type Slots = {
  store: string | null;
  digital: string | null;
  open: "digital" | "store" | null;
};

export default function StoresPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-5 py-8 text-[12px] text-muted">Loading stores…</main>}>
      <StoresList />
    </Suspense>
  );
}

function StoresList() {
  const router = useRouter();
  const [shops, setShops] = useState<ShopRow[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slots | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/shops")
      .then((res) =>
        readJson(res, {
          shops: [] as ShopRow[],
          currentId: null as string | null,
          slots: null as Slots | null,
          error: "",
        }),
      )
      .then((json) => {
        if (json.error === "Unauthorized") {
          window.location.replace("/admin/signup");
          return;
        }
        setShops(json.shops ?? []);
        setCurrentId(json.currentId ?? null);
        setSlots(json.slots ?? null);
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

  const canAdd = Boolean(slots?.open);
  const addLabel =
    slots?.open === "digital" ? "Add digital store" : slots?.open === "store" ? "Add physical store" : "Add store";

  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[16px] font-semibold tracking-[-0.02em]">Stores</h1>
          <p className="mt-1 text-[12px] text-muted">
            One physical shop and one digital shop per account.
          </p>
        </div>
        {canAdd ? (
          <Link href={`/stores/new?mode=${slots?.open || "store"}`} className="p-btn p-btn-primary shrink-0">
            {addLabel}
          </Link>
        ) : null}
      </div>
      {error ? <p className="mb-3 text-[12px] text-danger">{error}</p> : null}
      <ul className="space-y-2">
        {shops.map((shop) => (
          <li key={shop.id} className="p-card flex flex-wrap items-center gap-2.5 px-3 py-3 sm:gap-3">
            <button type="button" onClick={() => void openShop(shop.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-ink text-[12px] font-medium text-cream">
                {shop.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-medium">{shop.name}</span>
                  <span className="p-badge bg-[#f4f5f7] text-[#4b5563]">
                    {shop.sell_mode === "digital" ? "Digital" : "Physical"}
                  </span>
                  {shop.id === currentId ? <span className="p-badge bg-[#f6efe4] text-[#6a4f2a]">Current</span> : null}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted">
                  {storefrontHost(shop)}
                  {shop.city ? ` · ${shop.city}` : ""}
                </span>
              </span>
            </button>
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <Link href={storefrontPath(shop)} className="p-btn p-btn-secondary" target="_blank" rel="noreferrer">
                View website
              </Link>
              <button type="button" onClick={() => void openShop(shop.id)} className="p-btn p-btn-primary">
                Open
              </button>
            </div>
          </li>
        ))}
      </ul>
      {shops.length === 0 && !error ? (
        <div className="p-card px-5 py-12 text-center">
          <p className="text-[13px] font-medium">No stores yet</p>
          <p className="mt-1 text-[12px] text-muted">Start with a physical shop or a digital downloads shop.</p>
          <Link href="/stores/new" className="p-btn p-btn-primary mt-4">
            Create store
          </Link>
        </div>
      ) : null}
      {shops.length > 0 && !canAdd ? (
        <p className="mt-4 text-center text-[12px] text-muted">
          You already have both a physical store and a digital store on this account.
        </p>
      ) : null}
    </main>
  );
}
