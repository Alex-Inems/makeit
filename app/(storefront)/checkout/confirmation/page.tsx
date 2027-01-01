"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { formatMoney } from "@/lib/shop/money";
import { isOnlineCheckoutMethod, methodFromOrder } from "@/lib/shop/payments";
import { whatsappHref } from "@/lib/storefront/model";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { trackStorePurchase } from "@/components/storefront/meta-pixel";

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

const STOP_REASONS = [
  "I closed the payment page",
  "The payment was declined",
  "I did not have enough money",
  "The details were wrong",
  "I will pay later",
  "Something else went wrong",
];

type DownloadItem = {
  product_id: string;
  title: string;
  filename: string | null;
  ready: boolean;
  download_path: string | null;
};

function ConfirmationBody() {
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const [order, setOrder] = useState<Order | null>(null);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [phase, setPhase] = useState<"checking" | "paid" | "unpaid">("checking");
  const [whyOpen, setWhyOpen] = useState(false);
  const [whyChoice, setWhyChoice] = useState("");
  const told = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("order") || "";
    const cancelled = params.get("status") === "cancelled";
    if (!id) {
      if (cancelled) {
        setPhase("unpaid");
        setWhyOpen(true);
      } else {
        setError("Could not load this order. Check your connection and try again.");
      }
      return;
    }

    const token = new URLSearchParams(window.location.search).get("t") || "";
    function loadOrder() {
      const ticket = token ? `?t=${encodeURIComponent(token)}` : "";
      return storeFetch(`/api/shop/orders/${id}${ticket}`, undefined, pathname)
        .then(async (res) => {
          if (!res.ok) throw new Error(res.status === 404 ? "missing" : "offline");
          return res.json();
        })
        .then((json) => {
          if (!json.order) throw new Error("missing");
          setOrder(json.order);
          setError("");
          const paid = String(json.order.financial_status || "").toLowerCase() === "paid";
          if (paid) {
            setPhase("paid");
            trackStorePurchase(json.order);
          } else if (cancelled) {
            setPhase("unpaid");
            setWhyOpen(true);
          }
          return json.order as Order;
        });
    }

    function pollPaid() {
      return storeFetch(
        "/api/shop/checkout/confirm",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_id: id }),
        },
        pathname,
      ).catch(() => undefined);
    }

    void pollPaid().finally(() => {
      void loadOrder().catch((error: unknown) => {
        if (cancelled) {
          setPhase("unpaid");
          setWhyOpen(true);
          return;
        }
        const missing = error instanceof Error && error.message === "missing";
        setError(
          missing
            ? "We could not open this order on this page. Go back to the store and open it from your account."
            : "Could not load this order. Check your connection and try again.",
        );
      });
    });

    // Webhook marks paid. This poll only reads stored order state.
    let tries = 0;
    const limit = cancelled ? 2 : 8;
    const timer = window.setInterval(() => {
      tries += 1;
      void pollPaid()
        .then(() => loadOrder())
        .then((row) => {
          const paid = String(row?.financial_status || "").toLowerCase() === "paid";
          if (paid || tries >= limit) {
            window.clearInterval(timer);
            if (paid) {
              setPhase("paid");
              void storeFetch(`/api/shop/orders/${id}/downloads`, undefined, pathname)
                .then((res) => res.json())
                .then((json) => setDownloads(Array.isArray(json.items) ? json.items : []))
                .catch(() => undefined);
            } else {
              setPhase("unpaid");
              setWhyOpen(true);
            }
          }
        })
        .catch(() => {
          if (tries >= limit) {
            window.clearInterval(timer);
            setPhase("unpaid");
            setWhyOpen(true);
          }
        });
    }, cancelled ? 1200 : 2500);

    void storeFetch(`/api/shop/orders/${id}/downloads`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => setDownloads(Array.isArray(json.items) ? json.items : []))
      .catch(() => undefined);
    void storeFetch("/api/shop/catalog", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setPhone(json.shop?.phone || json.shop?.whatsapp || "");
      });

    return () => window.clearInterval(timer);
  }, [pathname]);

  useEffect(() => {
    if (phase !== "unpaid" || !order || told.current) return;
    told.current = true;
    setWhyOpen(true);
    const token = new URLSearchParams(window.location.search).get("t") || "";
    void storeFetch(
      "/api/shop/checkout/incomplete",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: order.id, t: token }),
      },
      pathname,
    ).catch(() => undefined);
  }, [phase, order, pathname]);

  if (phase === "unpaid" && !order) {
    return (
      <main className="sf-page sf-checkout-pay">
        <PaymentWhy open={whyOpen} choice={whyChoice} onChoose={(reason) => { setWhyChoice(reason); setWhyOpen(false); }} onClose={() => setWhyOpen(false)} />
        <section className="sf-pay-card">
          <h1 className="sf-title">Payment was not completed</h1>
          <p className="sf-meta">Nothing was received, so there is no receipt.</p>
          <div style={{ display: "grid", gap: 12, marginTop: 24 }}>
            <button type="button" className="sf-btn-secondary" onClick={() => setWhyOpen(true)}>
              Tell us what happened
            </button>
            <Link href={storeHref("/", pathname)} className="sf-btn-secondary">
              Back to store
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (error || !order || phase === "checking") {
    return (
      <main className="sf-page">
        <h1 className="sf-title">{error ? "Checking your payment" : "Checking your payment"}</h1>
        {error ? (
          <div className="sf-error">
            <p>{error}</p>
          </div>
        ) : (
          <div className="sf-skel sf-skel-line" />
        )}
      </main>
    );
  }

  const wa = whatsappHref(phone, `Hello, I just placed order ${order.name}`);
  const method = methodFromOrder(order);
  const paid = phase === "paid" || String(order.financial_status || "").toLowerCase() === "paid";
  const online = isOnlineCheckoutMethod(method);

  async function chooseReason(reason: string) {
    setWhyChoice(reason);
    const token = new URLSearchParams(window.location.search).get("t") || "";
    await storeFetch(
      "/api/shop/checkout/incomplete",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: order?.id, t: token, reason }),
      },
      pathname,
    ).catch(() => undefined);
    setWhyOpen(false);
  }

  async function payAgain() {
    if (!order) return;
    setPaying(true);
    setPayError("");
    try {
      const start = await storeFetch(
        "/api/shop/checkout/start-pay",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_id: order.id }),
        },
        pathname,
      );
      const started = await start.json();
      if (!start.ok) throw new Error(started.error || "Could not start payment");
      if (started.already_paid) {
        setOrder({ ...order, financial_status: "paid" });
        setPaying(false);
        return;
      }
      if (started.checkout_url) {
        window.location.href = String(started.checkout_url);
        return;
      }
      setPaying(false);
      setPayError("Payment is still confirming. Refresh in a moment.");
    } catch (error) {
      setPaying(false);
      setPayError(error instanceof Error ? error.message : "Could not open payment.");
    }
  }

  return (
    <main className="sf-page sf-checkout-pay">
      {paid ? null : (
        <PaymentWhy open={whyOpen} choice={whyChoice} onChoose={(reason) => void chooseReason(reason)} onClose={() => setWhyOpen(false)} />
      )}
      <section className="sf-pay-card">
      {paid ? (
        <div className="sf-success" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M5 12.5l4.2 4.2L19 7" />
          </svg>
        </div>
      ) : null}
      <h1 className="sf-title">{paid ? "Payment received" : "Payment was not completed"}</h1>
      {paid ? <p className="sf-meta">Order number {order.name}</p> : <p className="sf-meta">Nothing was received, so there is no receipt. We sent you an email asking what happened.</p>}
      {paid ? (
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
      ) : null}
      {paid ? (
      <div className="sf-subtotal">
        <span>Total</span>
        <span>{formatMoney(order.total_price)}</span>
      </div>
      ) : null}
      <div style={{ textAlign: "left", marginTop: 20 }}>
        {paid ? (
          <p className="sf-meta">Payment received.</p>
        ) : (
          <>
            <p className="sf-meta" style={{ marginBottom: 10 }}>
              {whyChoice ? `You told us: ${whyChoice}.` : "Choose what stopped the payment, or try again."}
            </p>
            {payError ? <p className="sf-field-error">{payError}</p> : null}
            {online ? (
              <button type="button" className="sf-cta" disabled={paying} onClick={() => void payAgain()}>
                {paying ? "Opening…" : `Try payment again`}
              </button>
            ) : null}
          </>
        )}
      </div>
      {paid && downloads.length ? (
        <div style={{ textAlign: "left", marginTop: 24 }}>
          <h2 className="sf-meta" style={{ fontWeight: 600, marginBottom: 8 }}>
            Your downloads
          </h2>
          {!paid ? (
            <p className="sf-meta" style={{ marginBottom: 10 }}>
              Waiting for payment… Downloads unlock automatically when payment confirms.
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
        {paid ? (
          <Link href={storeHref(`/account/orders/${order.id}`, pathname)} className="sf-cta">
            View / print receipt
          </Link>
        ) : (
          <button type="button" className="sf-btn-secondary" onClick={() => setWhyOpen(true)}>
            Tell us what happened
          </button>
        )}
        <Link href={storeHref("/", pathname)} className="sf-btn-secondary">
          Back to store
        </Link>
        {wa ? (
          <a href={wa} className="sf-btn-secondary sf-btn-whatsapp" rel="noopener noreferrer">
            Contact on WhatsApp
          </a>
        ) : null}
      </div>
      </section>
    </main>
  );
}

function PaymentWhy({
  open,
  choice,
  onChoose,
  onClose,
}: {
  open: boolean;
  choice: string;
  onChoose: (reason: string) => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="sf-why-back" role="presentation" onClick={onClose}>
      <div className="sf-why" role="dialog" aria-modal="true" aria-labelledby="sf-why-title" onClick={(event) => event.stopPropagation()}>
        <h2 id="sf-why-title">What happened?</h2>
        <p>Payment was not completed, so there is no receipt. Choose the closest reason.</p>
        <div className="sf-why-list">
          {STOP_REASONS.map((reason) => (
            <button key={reason} type="button" onClick={() => onChoose(reason)}>
              {reason}
            </button>
          ))}
        </div>
        {choice ? <p className="sf-why-thanks">Saved. Thank you.</p> : null}
      </div>
    </div>
  );
}
