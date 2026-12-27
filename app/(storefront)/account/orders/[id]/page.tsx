"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { OrderReceipt, type ReceiptOrder, type ReceiptShop } from "@/components/receipts/order-receipt";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";

export default function AccountOrderPage() {
  return (
    <Suspense fallback={<main className="sf-page"><h1 className="sf-title">Order</h1></main>}>
      <OrderInner />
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

function OrderInner() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const [order, setOrder] = useState<ReceiptOrder | null>(null);
  const [shop, setShop] = useState<ReceiptShop>({ name: "Store" });
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    void storeFetch(`/api/shop/orders/${id}`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => setOrder(json.order || null))
      .finally(() => setReady(true));
    void storeFetch(`/api/shop/orders/${id}/downloads`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => setDownloads(Array.isArray(json.items) ? json.items : []))
      .catch(() => undefined);
    void storeFetch("/api/shop/catalog", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (json.shop) {
          setShop({
            name: json.shop.name || "Store",
            phone: json.shop.phone || json.shop.whatsapp || null,
            email: json.shop.email || null,
            city: json.shop.city || null,
            currency: json.shop.currency || "NGN",
          });
        }
      });
  }, [id, pathname]);

  if (!ready) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Order</h1>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Order</h1>
        <div className="sf-account-empty">
          <p>We couldn’t find that order</p>
          <Link href={storeHref("/account", pathname)} className="sf-link">
            Back to account
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="sf-page sf-account">
      <p className="sf-account-back">
        <Link href={storeHref("/account", pathname)} className="sf-link">
          Back to account
        </Link>
      </p>
      {downloads.length ? (
        <section className="sf-account-downloads">
          <h2 className="sf-section-title">Downloads</h2>
          <ul>
            {downloads.map((item) => (
              <li key={item.product_id}>
                <div>
                  <p>{item.title}</p>
                  <p className="sf-meta">{item.filename || "Digital file"}</p>
                </div>
                {item.ready && item.download_path ? (
                  <a href={item.download_path} className="sf-btn-secondary">
                    Download
                  </a>
                ) : (
                  <span className="sf-meta">Unlocks after payment</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <OrderReceipt order={order} shop={shop} />
    </main>
  );
}
