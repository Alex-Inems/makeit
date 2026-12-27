"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { formatOrderDate, orderStatusClass, orderStatusLabel, type OrderLineView } from "@/lib/storefront/orders";
import { ProductImage } from "@/components/storefront/placeholder";

export default function AccountPage() {
  return (
    <Suspense fallback={<main className="sf-page"><h1 className="sf-title">Account</h1></main>}>
      <AccountBody />
    </Suspense>
  );
}

function AccountBody() {
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const router = useRouter();
  const [data, setData] = useState<{
    customer: { email: string; first_name: string | null } | null;
    orders: Array<{
      id: string;
      name: string;
      total_price: number;
      financial_status: string;
      created_at?: string | null;
      lines?: OrderLineView[];
    }>;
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
                  {(order.lines ?? []).length ? (
                    <ul className="sf-account-lines">
                      {order.lines?.map((line) => (
                        <li key={line.id}>
                          <div className="sf-account-line-media">
                            <ProductImage src={line.image} alt={line.title} />
                          </div>
                          <div className="sf-account-line-copy">
                            <span className="sf-account-line-name">
                              {line.title}
                              {line.quantity > 1 ? <em>× {line.quantity}</em> : null}
                            </span>
                            {line.description ? <span className="sf-account-line-desc">{line.description}</span> : null}
                            <span className="sf-account-line-price">{formatMoney(line.price * line.quantity)}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="sf-account-line-name">{order.name}</span>
                  )}
                  <div className="sf-account-order-foot">
                    <span>
                      {formatOrderDate(order.created_at)}
                      {formatOrderDate(order.created_at) ? " · " : ""}
                      {order.name}
                    </span>
                    <span className={`sf-account-status ${orderStatusClass(order.financial_status)}`}>{orderStatusLabel(order.financial_status)}</span>
                    <strong>{formatMoney(order.total_price)}</strong>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
