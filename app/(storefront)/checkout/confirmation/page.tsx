"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { formatMoney } from "@/lib/shop/money";
import { whatsappHref } from "@/lib/storefront/model";
import { storeFetch, storeHref } from "@/lib/storefront/client";

type Order = {
  id: string;
  name: string;
  total_price: number;
  phone?: string | null;
  order_line_items?: Array<{ title: string; quantity: number; price: number }>;
};

export default function ConfirmationPage() {
  return (
    <Suspense
      fallback={
        <main className="sf-page">
          <h1 className="sf-title">Order placed</h1>
        </main>
      }
    >
      <ConfirmationBody />
    </Suspense>
  );
}

function ConfirmationBody() {
  const pathname = usePathname();
  const [order, setOrder] = useState<Order | null>(null);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("order") || "";
    if (!id) {
      setError("Could not load this order. Check your connection and try again.");
      return;
    }
    void storeFetch(`/api/shop/orders/${id}`, undefined, pathname)
      .then(async (res) => {
        if (!res.ok) throw new Error("offline");
        return res.json();
      })
      .then((json) => {
        if (!json.order) throw new Error("offline");
        setOrder(json.order);
      })
      .catch(() => setError("Could not load this order. Check your connection and try again."));
    void storeFetch("/api/shop/catalog", undefined, pathname)
      .then((res) => res.json())
      .then((json) => setPhone(json.shop?.phone || ""));
  }, [pathname]);

  if (error) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Order placed</h1>
        <div className="sf-error">
          <p>{error}</p>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Order placed</h1>
        <div className="sf-skel sf-skel-line" />
      </main>
    );
  }

  const wa = whatsappHref(phone, `Hello, I just placed order ${order.name}`);

  return (
    <main className="sf-page" style={{ textAlign: "center" }}>
      <div className="sf-success" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M5 12.5l4.2 4.2L19 7" />
        </svg>
      </div>
      <h1 className="sf-title">Order placed</h1>
      <p className="sf-meta">Order number {order.name}</p>
      <ul style={{ marginTop: 24, textAlign: "left" }}>
        {(order.order_line_items ?? []).map((line, index) => (
          <li key={index} className="sf-line" style={{ alignItems: "flex-start" }}>
            <div className="sf-line-body">
              <p className="sf-line-name">
                {line.title} × {line.quantity}
              </p>
              <p className="sf-price" style={{ margin: 0 }}>
                {formatMoney(line.price * line.quantity)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="sf-subtotal">
        <span>Total</span>
        <span>{formatMoney(order.total_price)}</span>
      </div>
      <Link href={storeHref("/", pathname)} className="sf-cta" style={{ marginTop: 24 }}>
        Back to store
      </Link>
      {wa ? (
        <a href={wa} className="sf-btn-secondary sf-btn-whatsapp" style={{ marginTop: 12 }} rel="noopener noreferrer">
          Contact on WhatsApp
        </a>
      ) : null}
    </main>
  );
}
