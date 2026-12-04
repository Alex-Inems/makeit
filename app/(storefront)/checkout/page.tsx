"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch, storeHref } from "@/lib/storefront/client";

export default function CheckoutPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-5xl px-5 py-20 text-sm text-muted">Loading checkout…</main>}>
      <CheckoutBody />
    </Suspense>
  );
}

function CheckoutBody() {
  const router = useRouter();
  const pathname = usePathname();
  const [cart, setCart] = useState<{ total: number; lines: unknown[] } | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void storeFetch("/api/shop/cart", undefined, pathname)
      .then((res) => res.json())
      .then(setCart);
  }, [pathname]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const res = await storeFetch(
      "/api/shop/checkout",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries())),
      },
      pathname,
    );
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Checkout failed");
      return;
    }
    router.push(storeHref(`/account/orders/${json.order.id}`, pathname));
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-12 px-5 py-12 md:grid-cols-[1.2fr_.8fr]">
      <form onSubmit={onSubmit} className="space-y-3">
        <h1 className="mb-4 text-2xl tracking-tight">Checkout</h1>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <p className="text-[13px] font-medium">Contact</p>
        <input name="email" type="email" required placeholder="Email" className="h-11 w-full rounded-md border border-[#8a8a8a] px-3" />
        <p className="mt-4 text-[13px] font-medium">Delivery</p>
        <div className="grid grid-cols-2 gap-3">
          <input name="first_name" required placeholder="First name" className="h-11 rounded-md border border-[#8a8a8a] px-3" />
          <input name="last_name" required placeholder="Last name" className="h-11 rounded-md border border-[#8a8a8a] px-3" />
        </div>
        <input name="address1" required placeholder="Address" className="h-11 w-full rounded-md border border-[#8a8a8a] px-3" />
        <input name="city" required defaultValue="Lagos" placeholder="City" className="h-11 w-full rounded-md border border-[#8a8a8a] px-3" />
        <input name="phone" placeholder="Phone" className="h-11 w-full rounded-md border border-[#8a8a8a] px-3" />
        <p className="text-[13px] text-[#6a6a6a]">Payment · Manual (test mode)</p>
        <button type="submit" disabled={saving} className="store-btn mt-2 w-full">
          {saving ? "Placing order…" : `Pay now${cart ? ` · ${formatMoney(cart.total)}` : ""}`}
        </button>
      </form>
      <aside className="bg-[#f5f5f0] p-6 text-[14px]">
        <p className="font-medium">Order summary</p>
        <p className="mt-2 text-[#6a6a6a]">{cart?.lines?.length ?? 0} items</p>
        <p className="mt-6 text-xl">{cart ? formatMoney(cart.total) : "—"}</p>
      </aside>
    </main>
  );
}
