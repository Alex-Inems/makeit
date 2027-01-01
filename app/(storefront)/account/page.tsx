"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { formatOrderDate, orderStatusClass, orderStatusLabel, type OrderLineView } from "@/lib/storefront/orders";
import { ProductImage } from "@/components/storefront/placeholder";
import { OwnerDashboardLink } from "@/components/storefront/owner-dashboard-link";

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
    customer: { email: string; first_name: string | null; accepts_marketing?: boolean } | null;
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

  async function hideOrder(id: string) {
    const previous = data;
    setData((current) => (current ? { ...current, orders: current.orders.filter((order) => order.id !== id) } : current));
    const res = await storeFetch(
      "/api/shop/account",
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hide_order: id }) },
      pathname,
    );
    if (!res.ok) setData(previous);
  }

  async function signOut() {
    await storeFetch("/api/shop/account", { method: "DELETE" }, pathname);
    window.location.assign(storeHref("/account/login", pathname));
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

      <OwnerDashboardLink pathname={pathname} />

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
                <SwipeOrder onDelete={() => void hideOrder(order.id)}>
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
                </SwipeOrder>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function SwipeOrder({ children, onDelete }: { children: React.ReactNode; onDelete: () => void }) {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef({ x: 0, y: 0, base: 0, axis: "" as "" | "x" | "y" });
  const reveal = 88;

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    start.current = { x: event.clientX, y: event.clientY, base: x, axis: "" };
    setDragging(true);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    if (!start.current.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      start.current.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (start.current.axis === "x") event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (start.current.axis !== "x") return;
    setX(Math.min(0, Math.max(-168, start.current.base + dx)));
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    setDragging(false);
    if (start.current.axis !== "x") return;
    const next = Math.min(0, Math.max(-168, start.current.base + (event.clientX - start.current.x)));
    if (next <= -120) {
      onDelete();
      return;
    }
    setX(next <= -36 ? -reveal : 0);
  }

  return (
    <div className="sf-order-swipe">
      <button type="button" className="sf-order-swipe-delete" tabIndex={x < 0 ? 0 : -1} aria-hidden={x >= 0} onClick={onDelete}>
        Delete
      </button>
      <div
        className={`sf-order-swipe-card${dragging ? " is-dragging" : ""}`}
        style={{ transform: `translateX(${x}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(event) => {
          if (start.current.axis === "x") {
            event.preventDefault();
            event.stopPropagation();
            start.current.axis = "";
            return;
          }
          if (x < 0) {
            event.preventDefault();
            event.stopPropagation();
            setX(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
