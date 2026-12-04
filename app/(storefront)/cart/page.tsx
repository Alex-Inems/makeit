"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch, storeHref } from "@/lib/storefront/client";

type Cart = {
  lines: Array<{ id: string; title: string; quantity: number; price: number }>;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
};

export default function CartPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-5 py-20 text-sm text-[#6a6a6a]">Loading cart…</main>}>
      <CartBody />
    </Suspense>
  );
}

function CartBody() {
  const pathname = usePathname();
  const [cart, setCart] = useState<Cart | null>(null);

  async function load() {
    const res = await storeFetch("/api/shop/cart", undefined, pathname);
    setCart(await res.json());
  }

  useEffect(() => {
    void load();
  }, [pathname]);

  async function update(line_id: string, quantity: number) {
    await storeFetch(
      "/api/shop/cart",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(quantity < 1 ? { remove_id: line_id } : { line_id, quantity }),
      },
      pathname,
    );
    await load();
  }

  if (!cart) return <main className="mx-auto max-w-3xl px-5 py-20 text-sm text-[#6a6a6a]">Loading cart…</main>;

  return (
    <main className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="text-3xl tracking-tight">Your cart</h1>
      {(cart.lines ?? []).length === 0 ? (
        <p className="mt-8 text-[#6a6a6a]">
          Your cart is empty.{" "}
          <Link href={storeHref("/collections/all", pathname)} className="underline">
            Continue shopping
          </Link>
        </p>
      ) : (
        <>
          <ul className="mt-8 divide-y divide-[#e8e8e1]">
            {cart.lines.map((line) => (
              <li key={line.id} className="flex items-center justify-between py-5 text-[14px]">
                <div>
                  <p>{line.title}</p>
                  <p className="text-[#6a6a6a]">{formatMoney(line.price)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => void update(line.id, line.quantity - 1)} className="h-8 w-8 border border-[#121212]">
                    −
                  </button>
                  <span>{line.quantity}</span>
                  <button type="button" onClick={() => void update(line.id, line.quantity + 1)} className="h-8 w-8 border border-[#121212]">
                    +
                  </button>
                  <span className="w-24 text-right">{formatMoney(line.price * line.quantity)}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 space-y-2 text-[14px]">
            <Row label="Subtotal" value={formatMoney(cart.subtotal)} />
            <Row label="Shipping" value={formatMoney(cart.shipping)} />
            <Row label="Taxes" value={formatMoney(cart.tax)} />
            <Row label="Total" value={formatMoney(cart.total)} />
          </div>
          <Link href={storeHref("/checkout", pathname)} className="store-btn mt-8 w-full">
            Check out
          </Link>
        </>
      )}
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-[#6a6a6a]">{label}</span>
      <span>{value}</span>
    </div>
  );
}
