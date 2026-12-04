"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch } from "@/lib/storefront/client";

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
  const [order, setOrder] = useState<{
    name: string;
    financial_status: string;
    fulfillment_status: string;
    total_price: number;
    order_line_items: Array<{ title: string; quantity: number; price: number }>;
  } | null>(null);

  useEffect(() => {
    void storeFetch(`/api/shop/orders/${id}`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => setOrder(json.order));
  }, [id, pathname]);

  if (!order) return <main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Loading order…</main>;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-sm text-muted">Thank you</p>
      <h1 className="mt-1 text-3xl font-semibold">{order.name}</h1>
      <p className="mt-2 text-sm">
        {order.financial_status} · {order.fulfillment_status}
      </p>
      <ul className="mt-8 divide-y divide-line">
        {order.order_line_items?.map((line, i) => (
          <li key={i} className="flex justify-between py-3 text-sm">
            <span>
              {line.title} × {line.quantity}
            </span>
            <span>{formatMoney(line.price * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-right font-medium">{formatMoney(order.total_price)}</p>
    </main>
  );
}
