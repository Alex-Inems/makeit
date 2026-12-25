"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch, storeHref } from "@/lib/storefront/client";

export default function AccountPage() {
  return (
    <Suspense fallback={<main className="sf-page"><h1 className="sf-title">Account</h1></main>}>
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
      .then((json) => {
        if (!json.customer) {
          router.replace(storeHref("/account/login", pathname));
          return;
        }
        setData(json);
      });
  }, [pathname, router]);

  async function signOut() {
    await storeFetch("/api/shop/account", { method: "DELETE" }, pathname);
    router.push(storeHref("/account/login", pathname));
    router.refresh();
  }

  if (!data?.customer) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Account</h1>
      </main>
    );
  }

  const name = data.customer.first_name?.trim() || "Your account";
  const initial = (data.customer.first_name || data.customer.email || "A").trim().charAt(0).toUpperCase();

  return (
    <main className="sf-page sf-account">
      <header className="sf-account-head">
        <span className="sf-account-avatar" aria-hidden="true">
          {initial}
        </span>
        <div>
          <h1 className="sf-title">{name}</h1>
          <p className="sf-meta">{data.customer.email}</p>
        </div>
        <button type="button" className="sf-btn-secondary sf-account-signout" onClick={() => void signOut()}>
          Sign out
        </button>
      </header>

      <section>
        <h2 className="sf-section-title">Orders</h2>
        {data.orders.length === 0 ? (
          <div className="sf-account-empty">
            <p>No orders yet</p>
            <Link href={storeHref("/", pathname)} className="sf-link">
              Browse products
            </Link>
          </div>
        ) : (
          <ul className="sf-account-orders">
            {data.orders.map((order) => (
              <li key={order.id}>
                <Link href={storeHref(`/account/orders/${order.id}`, pathname)}>
                  <span className="sf-account-order-name">{order.name}</span>
                  <span className="sf-account-status">{orderStatus(order.financial_status)}</span>
                  <span className="sf-account-total">{formatMoney(order.total_price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function orderStatus(status: string) {
  const words = status.replaceAll("_", " ").trim();
  if (!words) return "Pending";
  return words.charAt(0).toUpperCase() + words.slice(1);
}
