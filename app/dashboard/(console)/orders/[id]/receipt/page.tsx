"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { OrderReceipt, type ReceiptOrder, type ReceiptShop } from "@/components/receipts/order-receipt";
import { Button, Card } from "@/components/admin/ui";

export default function AdminOrderReceiptPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading receipt…</p>}>
      <ReceiptBody />
    </Suspense>
  );
}

function ReceiptBody() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<ReceiptOrder | null>(null);
  const [shop, setShop] = useState<ReceiptShop>({ name: "Store" });
  const [error, setError] = useState("");

  useEffect(() => {
    void Promise.all([
      fetch(`/api/shop/orders/${id}`).then((res) => res.json()),
      fetch("/api/shop/bootstrap").then((res) => res.json()),
    ])
      .then(([orderJson, boot]) => {
        if (!orderJson.order) {
          setError(orderJson.error || "Order not found");
          return;
        }
        setOrder(orderJson.order);
        if (boot.shop) {
          setShop({
            name: boot.shop.name || "Store",
            phone: boot.shop.phone || null,
            email: boot.shop.customer_email || boot.shop.email || null,
            city: boot.shop.city || null,
            currency: boot.shop.currency || "NGN",
          });
        }
      })
      .catch(() => setError("Could not load receipt"));
  }, [id]);

  if (error) {
    return (
      <Card className="mx-auto max-w-xl p-4 text-sm text-danger">
        {error}
        <div className="mt-3">
          <Button href={`/dashboard/orders/${id}`} variant="secondary">
            Back to order
          </Button>
        </div>
      </Card>
    );
  }

  if (!order) return <p className="text-sm text-muted">Loading receipt…</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 no-print">
        <Link href={`/dashboard/orders/${id}`} className="text-[13px] text-accent">
          ← Back to order
        </Link>
      </div>
      <OrderReceipt order={order} shop={shop} />
    </div>
  );
}
