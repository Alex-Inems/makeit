"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";

type DownloadItem = {
  product_id: string;
  title: string;
  filename: string | null;
  ready: boolean;
  download_path: string | null;
};

export default function DownloadsPage() {
  return (
    <Suspense
      fallback={
        <main className="sf-page">
          <h1 className="sf-title">Your downloads</h1>
          <p className="sf-meta">Loading…</p>
        </main>
      }
    >
      <DownloadsBody />
    </Suspense>
  );
}

function DownloadsBody() {
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const search = useSearchParams();
  const orderId = search.get("order") || "";
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState<boolean | null>(null);
  const [items, setItems] = useState<DownloadItem[]>([]);

  useEffect(() => {
    if (!orderId) return;
    void storeFetch(`/api/shop/orders/${orderId}/downloads`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (Array.isArray(json.items) && json.items.length) {
          setItems(json.items);
          setPaid(Boolean(json.paid));
        }
      })
      .catch(() => undefined);
  }, [orderId, pathname]);

  async function claim(event: React.FormEvent) {
    event.preventDefault();
    if (!orderId) {
      setError("Open this page from your order email link.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await storeFetch(`/api/shop/orders/${orderId}/downloads/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }, pathname);
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not find downloads for that email.");
      return;
    }
    setPaid(Boolean(json.paid));
    setItems(Array.isArray(json.items) ? json.items : []);
  }

  return (
    <main className="sf-page" style={{ maxWidth: 480 }}>
      <h1 className="sf-title">Your downloads</h1>
      <p className="sf-meta">
        {orderId
          ? "Enter the email you used at checkout to unlock your files."
          : "Open the download link from your payment email, or view the order from your account."}
      </p>

      {orderId && !items.length ? (
        <form className="sf-auth-form" onSubmit={(event) => void claim(event)} style={{ marginTop: 20, textAlign: "left" }}>
          <label className="sf-field">
            Purchase email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@email.com"
              required
              autoComplete="email"
            />
          </label>
          {error ? (
            <p className="sf-auth-banner" role="alert" style={{ marginTop: 10 }}>
              {error}
            </p>
          ) : null}
          <button type="submit" className="sf-cta" disabled={busy} style={{ marginTop: 16 }}>
            {busy ? "Checking…" : "Show downloads"}
          </button>
        </form>
      ) : null}

      {paid === false ? (
        <p className="sf-meta" style={{ marginTop: 16 }}>
          This order is not paid yet. Complete payment, then come back here.
        </p>
      ) : null}

      {items.length ? (
        <ul style={{ display: "grid", gap: 10, marginTop: 24, textAlign: "left" }}>
          {items.map((item) => (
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
      ) : null}

      <div style={{ display: "grid", gap: 12, marginTop: 28 }}>
        {orderId ? (
          <Link href={storeHref(`/account/orders/${orderId}`, pathname)} className="sf-btn-secondary">
            View order
          </Link>
        ) : null}
        <Link href={storeHref("/", pathname)} className="sf-btn-secondary">
          Back to store
        </Link>
      </div>
    </main>
  );
}
