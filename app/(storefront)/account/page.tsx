"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch, storeHref } from "@/lib/storefront/client";

export default function AccountPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Loading…</main>}>
      <AccountBody />
    </Suspense>
  );
}

function AccountBody() {
  const pathname = usePathname();
  const router = useRouter();
  const [data, setData] = useState<{
    customer: { email: string; first_name: string | null } | null;
    orders: Array<{ id: string; name: string; total_price: number; financial_status: string }>;
    accountsEnabled?: boolean;
  } | null>(null);

  useEffect(() => {
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then(setData);
  }, [pathname]);

  async function signOut() {
    await storeFetch("/api/shop/account", { method: "DELETE" }, pathname);
    router.push(storeHref("/account/login", pathname));
    router.refresh();
  }

  if (!data?.customer) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-semibold">Account</h1>
        <p className="mt-4 text-sm text-muted">
          <Link href={storeHref("/account/login", pathname)} className="text-accent">
            Sign in
          </Link>{" "}
          or create an account to track orders.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Account</h1>
          <p className="mt-2 text-sm text-muted">
            {[data.customer.first_name, data.customer.email].filter(Boolean).join(" · ")}
          </p>
        </div>
        <button type="button" className="text-sm text-accent" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
      <ul className="mt-8 divide-y divide-line">
        {data.orders.length === 0 ? (
          <li className="py-3 text-sm text-muted">No orders yet.</li>
        ) : (
          data.orders.map((order) => (
            <li key={order.id} className="flex justify-between gap-3 py-3 text-sm">
              <Link href={storeHref(`/account/orders/${order.id}`, pathname)} className="text-accent">
                {order.name}
              </Link>
              <span>{order.financial_status}</span>
              <span>{formatMoney(order.total_price)}</span>
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
