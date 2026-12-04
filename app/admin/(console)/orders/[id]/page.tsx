"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Button, Card, PageHeader, statusTone } from "@/components/admin/ui";
import { formatMoney } from "@/lib/shop/money";

type Order = {
  id: string;
  name: string;
  email: string;
  financial_status: string;
  fulfillment_status: string;
  status: string;
  total_price: number;
  subtotal_price: number;
  total_shipping: number;
  total_tax: number;
  note: string | null;
  shipping_address: Record<string, string> | null;
  order_line_items: Array<{ id: string; title: string; quantity: number; price: number }>;
  transactions: Array<{ id: string; kind: string; status: string; amount: number; gateway: string }>;
  fulfillments: Array<{ id: string; tracking_number: string | null; status: string }>;
  customers: { first_name: string | null; last_name: string | null } | null;
};

export default function OrderDetailPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading order…</p>}>
      <OrderDetail />
    </Suspense>
  );
}

function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [tracking, setTracking] = useState("");

  async function load() {
    const res = await fetch(`/api/shop/orders/${id}`);
    const json = await res.json();
    setOrder(json.order);
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function act(action: string) {
    await fetch(`/api/shop/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, tracking_number: tracking }),
    });
    await load();
  }

  if (!order) return <p className="text-sm text-muted">Loading order…</p>;

  return (
    <div>
      <PageHeader
        title={order.name}
        subtitle={order.email}
        primary={
          order.fulfillment_status !== "fulfilled" && order.status === "open" ? (
            <Button onClick={() => void act("fulfill")}>Fulfill items</Button>
          ) : null
        }
        secondary={
          order.status === "open" ? (
            <Button variant="secondary" onClick={() => void act("cancel")}>
              Cancel order
            </Button>
          ) : null
        }
      />
      <div className="mb-4 flex gap-2">
        <Badge tone={statusTone(order.financial_status)}>{order.financial_status}</Badge>
        <Badge tone={statusTone(order.fulfillment_status)}>{order.fulfillment_status}</Badge>
        <Badge tone={statusTone(order.status)}>{order.status}</Badge>
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <Card>
            <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Unfulfilled ({order.order_line_items?.length ?? 0})</h2>
            <ul>
              {order.order_line_items?.map((line) => (
                <li key={line.id} className="flex justify-between px-4 py-3 text-sm">
                  <span>
                    {line.title} × {line.quantity}
                  </span>
                  <span>{formatMoney(line.price * line.quantity)}</span>
                </li>
              ))}
            </ul>
            {order.fulfillment_status !== "fulfilled" ? (
              <div className="flex gap-2 border-t border-line p-4">
                <input
                  value={tracking}
                  onChange={(e) => setTracking(e.target.value)}
                  placeholder="Tracking number"
                  className="h-9 flex-1 rounded-lg border border-line px-3 text-sm"
                />
                <Button onClick={() => void act("fulfill")}>Mark as fulfilled</Button>
              </div>
            ) : null}
          </Card>
          <Card>
            <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Paid</h2>
            <div className="space-y-1 px-4 py-3 text-sm">
              <Row label="Subtotal" value={formatMoney(order.subtotal_price)} />
              <Row label="Shipping" value={formatMoney(order.total_shipping)} />
              <Row label="Tax" value={formatMoney(order.total_tax)} />
              <Row label="Total" value={formatMoney(order.total_price)} />
            </div>
            <ul className="border-t border-line">
              {order.transactions?.map((tx) => (
                <li key={tx.id} className="flex justify-between px-4 py-2 text-sm">
                  <span>
                    {tx.kind} · {tx.gateway}
                  </span>
                  <span>
                    {tx.status} {formatMoney(tx.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-4 text-sm">
            <h2 className="font-semibold">Customer</h2>
            <p className="mt-2">
              {order.customers?.first_name} {order.customers?.last_name}
            </p>
            <p className="text-muted">{order.email}</p>
          </Card>
          <Card className="p-4 text-sm">
            <h2 className="font-semibold">Shipping address</h2>
            <p className="mt-2 whitespace-pre-line text-muted">
              {order.shipping_address
                ? `${order.shipping_address.address1 ?? ""}\n${order.shipping_address.city ?? ""} ${order.shipping_address.country ?? ""}`
                : "None"}
            </p>
          </Card>
          <Card className="p-4 text-sm">
            <h2 className="font-semibold">Fulfillments</h2>
            {(order.fulfillments ?? []).length === 0 ? (
              <p className="mt-2 text-muted">No fulfillments</p>
            ) : (
              order.fulfillments.map((f) => (
                <p key={f.id} className="mt-2">
                  {f.status} {f.tracking_number}
                </p>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}
