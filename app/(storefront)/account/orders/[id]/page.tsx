"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { OrderReceipt, type ReceiptOrder, type ReceiptShop } from "@/components/receipts/order-receipt";
import { storeFetch, storeHref } from "@/lib/storefront/client";

export default function AccountOrderPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Loading order…</main>}>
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
  const [order, setOrder] = useState<ReceiptOrder | null>(null);
  const [shop, setShop] = useState<ReceiptShop>({ name: "Store" });
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);

  useEffect(() => {
    void storeFetch(`/api/shop/orders/${id}`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => setOrder(json.order || null));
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

  if (!order) return <main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Loading order…</main>;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <div className="mb-4 no-print">
        <Link href={storeHref("/account", pathname)} className="text-sm text-accent">
          ← Back to account
        </Link>
      </div>
      {downloads.length ? (
        <section className="mb-6 rounded-2xl border border-line p-4 no-print">
          <h2 className="text-[15px] font-semibold">Downloads</h2>
          <ul className="mt-3 space-y-3">
            {downloads.map((item) => (
              <li key={item.product_id} className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-[12px] text-muted">{item.filename || "Digital file"}</p>
                </div>
                {item.ready && item.download_path ? (
                  <a href={item.download_path} className="p-btn p-btn-secondary">
                    Download
                  </a>
                ) : (
                  <span className="text-[12px] text-muted">Unlocks after payment</span>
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
