import type { StoreBrand } from "@/lib/storefront/model";
import type { StoreCollection, StoreProduct } from "@/lib/storefront/model";

const PREFIX = "makeit:catalog:";

export type OfflineCatalog = {
  savedAt: number;
  shop?: Partial<StoreBrand> & { handle?: string | null; currency?: string };
  products?: StoreProduct[];
  collections?: StoreCollection[];
};

function keyFor(storeKey: string) {
  return `${PREFIX}${storeKey || "default"}`;
}

export function readOfflineCatalog(storeKey: string): OfflineCatalog | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(keyFor(storeKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineCatalog;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeOfflineCatalog(storeKey: string, data: OfflineCatalog) {
  if (typeof window === "undefined") return;
  try {
    const prev = readOfflineCatalog(storeKey) || { savedAt: 0 };
    const next: OfflineCatalog = {
      savedAt: Date.now(),
      shop: data.shop ?? prev.shop,
      products: data.products ?? prev.products,
      collections: data.collections ?? prev.collections,
    };
    window.localStorage.setItem(keyFor(storeKey), JSON.stringify(next));
  } catch {
    // Quota / private mode — ignore.
  }
}
