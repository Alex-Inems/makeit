"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";

export function BuyButton({ variantId }: { variantId: string }) {
  return (
    <Suspense fallback={<button type="button" disabled className="store-btn mt-8 w-full disabled:opacity-50">Add to cart</button>}>
      <BuyButtonInner variantId={variantId} />
    </Suspense>
  );
}

function BuyButtonInner({ variantId }: { variantId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const [adding, setAdding] = useState(false);

  async function add() {
    setAdding(true);
    await storeFetch(
      "/api/shop/cart",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: variantId, quantity: 1 }),
      },
      pathname,
    );
    setAdding(false);
    router.push(storeHref("/cart", pathname));
  }

  return (
    <button type="button" onClick={() => void add()} disabled={adding} className="store-btn mt-8 w-full disabled:opacity-50">
      {adding ? "Adding…" : "Add to cart"}
    </button>
  );
}
