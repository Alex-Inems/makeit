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

function OrderInner() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const [order, setOrder] = useState<ReceiptOrder | null>(null);
  const [shop, setShop] = useState<ReceiptShop>({ name: "Store" });

  useEffect(() => {
    void storeFetch(`/api/shop/orders/${id}`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => setOrder(json.order || null));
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
      <OrderReceipt order={order} shop={shop} />
    </main>
  );
}
