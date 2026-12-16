"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { formatMoney } from "@/lib/shop/money";
import { emptyPay, methodFromOrder, type PublicPay } from "@/lib/shop/payments";
import { whatsappHref } from "@/lib/storefront/model";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { PayDetails } from "@/components/storefront/pay-details";

type Order = {
  id: string;
  name: string;
  total_price: number;
  financial_status?: string | null;
  note?: string | null;
  phone?: string | null;
  order_line_items?: Array<{ title: string; quantity: number; price: number }>;
  transactions?: Array<{ gateway?: string | null }>;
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

type DownloadItem = {
  product_id: string;
  title: string;
  filename: string | null;
  ready: boolean;
  download_path: string | null;
};

function ConfirmationBody() {
  const pathname = usePathname();
  const [order, setOrder] = useState<Order | null>(null);
  const [phone, setPhone] = useState("");
  const [pay, setPay] = useState<PublicPay>(emptyPay);
  const [error, setError] = useState("");
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("order") || "";
    if (!id) {
      setError("Could not load this order. Check your connection and try again.");
      return;
    }

    function loadOrder() {
      return storeFetch(`/api/shop/orders/${id}`, undefined, pathname)
        .then(async (res) => {
          if (!res.ok) throw new Error("offline");
          return res.json();
        })
        .then((json) => {
          if (!json.order) throw new Error("offline");
          setOrder(json.order);
          return json.order as Order;
        });
    }

    void loadOrder().catch(() => setError("Could not load this order. Check your connection and try again."));

    // Paystack webhook marks paid even if the shopper closed the popup — poll briefly.
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      void loadOrder()
        .then((row) => {
          if (String(row.financial_status || "").toLowerCase() === "paid" || tries >= 12) {
            window.clearInterval(timer);
            if (String(row.financial_status || "").toLowerCase() === "paid") {
              void storeFetch(`/api/shop/orders/${id}/downloads`, undefined, pathname)
                .then((res) => res.json())
                .then((json) => setDownloads(Array.isArray(json.items) ? json.items : []))
                .catch(() => undefined);
            }
          }
        })
        .catch(() => undefined);
    }, 2500);

    void storeFetch(`/api/shop/orders/${id}/downloads`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => setDownloads(Array.isArray(json.items) ? json.items : []))
      .catch(() => undefined);
    void storeFetch("/api/shop/catalog", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setPhone(json.shop?.phone || json.shop?.whatsapp || "");
        if (json.shop?.pay) setPay(json.shop.pay as PublicPay);
      });

    return () => window.clearInterval(timer);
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
  const method = methodFromOrder(order);
  const paid = String(order.financial_status || "").toLowerCase() === "paid";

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
      <div style={{ textAlign: "left", marginTop: 20 }}>
        {paid ? (
          <p className="sf-meta">Payment received.</p>
        ) : (
          <>
            <p className="sf-meta" style={{ marginBottom: 10 }}>
              Confirming payment… This updates automatically from Paystack even if you closed the payment window.
            </p>
            <PayDetails
              method={method}
              pay={pay}
              orderName={order.name}
              amount={order.total_price}
              payHref={method === "link" ? pay.payment_link : undefined}
            />
          </>
        )}
      </div>
      {downloads.length ? (
        <div style={{ textAlign: "left", marginTop: 24 }}>
          <h2 className="sf-meta" style={{ fontWeight: 600, marginBottom: 8 }}>
            Your downloads
          </h2>
          {!paid ? (
            <p className="sf-meta" style={{ marginBottom: 10 }}>
              Waiting for payment… Downloads unlock automatically when Paystack confirms.
            </p>
          ) : null}
          <ul style={{ display: "grid", gap: 10 }}>
            {downloads.map((item) => (
              <li key={item.product_id} className="sf-line" style={{ alignItems: "center" }}>
                <div className="sf-line-body">
                  <p className="sf-line-name">{item.title}</p>
                  <p className="sf-meta" style={{ margin: 0 }}>
                    {item.filename || "Digital file"}
                  </p>
                </div>
                {item.ready && item.download_path ? (
                  <a className="sf-btn-secondary" href={item.download_path} style={{ width: "auto", flexShrink: 0 }}>
                    Download
                  </a>
                ) : (
                  <span className="sf-meta">Unlocks after payment</span>
                )}
              </li>
            ))}
          </ul>
          <p className="sf-meta" style={{ marginTop: 12 }}>
            Lost this page?{" "}
            <Link href={storeHref(`/account/downloads?order=${order.id}`, pathname)} className="sf-link">
              Get downloads with your email
            </Link>
          </p>
        </div>
      ) : paid ? (
        <p className="sf-meta" style={{ marginTop: 20 }}>
          Bought a download?{" "}
          <Link href={storeHref(`/account/downloads?order=${order.id}`, pathname)} className="sf-link">
            Open downloads
          </Link>
        </p>
      ) : null}
      <div style={{ display: "grid", gap: 12, marginTop: 24 }}>
        <Link href={storeHref(`/account/orders/${order.id}`, pathname)} className="sf-cta">
          View / print receipt
        </Link>
        <Link href={storeHref("/", pathname)} className="sf-btn-secondary">
          Back to store
        </Link>
        {wa ? (
          <a href={wa} className="sf-btn-secondary sf-btn-whatsapp" rel="noopener noreferrer">
            Contact on WhatsApp
          </a>
        ) : null}
      </div>
    </main>
  );
}
