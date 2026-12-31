"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { prettyStatus } from "@/lib/admin/labels";
import { Badge, Button, Card, MobileSave, PageHeader, statusTone } from "@/components/admin/ui";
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
  bachs_charge_id?: string | null;
  fulfillments: Array<{ id: string; tracking_number: string | null; status: string }>;
  customers: { first_name: string | null; last_name: string | null } | null;
  profit?: number;
  yangaa_fee?: number;
  supplier_cost?: number;
  revenue?: number;
  customer_paid?: number | null;
  processing_fee?: number;
  store_share?: number;
  bank_fee?: number;
  bank_amount?: number;
  payout_paid?: boolean;
  payment_recorded?: boolean;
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
  const unpaid = String(order.financial_status || "").toLowerCase() !== "paid" && order.status === "open";
  const paidOnline = String(order.financial_status || "").toLowerCase() === "paid" && Boolean(order.bachs_charge_id);
  const toPack = !unpaid && order.fulfillment_status !== "fulfilled" && order.status === "open";
  const showMobileActions = unpaid || toPack || order.status === "open";

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={order.name}
        subtitle={`${formatMoney(order.total_price)} · ${order.email}`}
        hideActionsOnMobile
        primary={toPack ? <Button onClick={() => void act("fulfill")}>Mark packed</Button> : null}
        secondary={
          <>
            {unpaid ? (
              <Button variant="secondary" onClick={() => void act("mark_paid")}>
                Mark paid
              </Button>
            ) : null}
            {paidOnline ? (
              <Button variant="secondary" onClick={() => void act("refund")}>
                Refund
              </Button>
            ) : null}
            <Button href={`/dashboard/orders/${order.id}/receipt`} variant="secondary">
              Receipt
            </Button>
            {order.status === "open" ? (
              <Button variant="secondary" onClick={() => void act("cancel")}>
                Cancel order
              </Button>
            ) : null}
          </>
        }
      />
      <div className="mb-3 flex flex-wrap gap-2">
        <Badge tone={statusTone(order.financial_status)}>{prettyStatus(order.financial_status)}</Badge>
        {!unpaid ? (
          <Badge tone={statusTone(order.fulfillment_status)}>{prettyStatus(order.fulfillment_status)}</Badge>
        ) : null}
      </div>

      {showMobileActions ? (
        <div className="mb-4 grid gap-2 md:hidden">
          {unpaid ? (
            <Button onClick={() => void act("mark_paid")}>Mark paid</Button>
          ) : null}
          {paidOnline ? (
            <Button variant="secondary" onClick={() => void act("refund")}>
              Refund
            </Button>
          ) : null}
          {toPack ? (
            <>
              <input
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
                placeholder="Tracking (optional)"
                className="p-input"
              />
              <Button onClick={() => void act("fulfill")} variant={unpaid ? "secondary" : "primary"}>
                Mark packed
              </Button>
            </>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <Button href={`/dashboard/orders/${order.id}/receipt`} variant="secondary">
              Receipt
            </Button>
            {order.status === "open" ? (
              <Button variant="secondary" onClick={() => void act("cancel")}>
                Cancel
              </Button>
            ) : (
              <span />
            )}
          </div>
        </div>
      ) : (
        <div className="mb-4 md:hidden">
          <Button href={`/dashboard/orders/${order.id}/receipt`} variant="secondary">
            View receipt
          </Button>
        </div>
      )}

      <div className="space-y-3">
        <Card>
          <h2 className="border-b border-line px-3 py-2.5 text-[14px] font-semibold md:px-4 md:py-3 md:text-[15px]">Items</h2>
          <ul>
            {order.order_line_items?.map((line) => (
              <li key={line.id} className="flex justify-between gap-3 px-3 py-2.5 text-[14px] md:px-4 md:py-3 md:text-[15px]">
                <span>
                  {line.title} × {line.quantity}
                </span>
                <span className="shrink-0">{formatMoney(line.price * line.quantity)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="border-b border-line px-3 py-2.5 text-[14px] font-semibold md:px-4 md:py-3 md:text-[15px]">Payment</h2>
          <div className="space-y-2 px-3 py-2.5 text-[14px] md:px-4 md:py-3 md:text-[15px]">
            <Row label="Items" value={formatMoney(order.subtotal_price)} />
            <Row label="Delivery" value={formatMoney(order.total_shipping)} />
            <Row label="Tax" value={formatMoney(order.total_tax)} />
            <Row label="Total" value={formatMoney(order.total_price)} />
          </div>
        </Card>
        <Card>
          <h2 className="border-b border-line px-3 py-2.5 text-[14px] font-semibold md:px-4 md:py-3 md:text-[15px]">Earnings</h2>
          <div className="space-y-2 px-3 py-2.5 text-[14px] md:px-4 md:py-3 md:text-[15px]">
            <Row label="Price" value={formatMoney(order.total_price)} />
            <Row label="Customer paid" value={order.customer_paid ? formatMoney(order.customer_paid) : "—"} />
            <Row label="Payment fee, paid by the customer" value={order.processing_fee ? formatMoney(order.processing_fee) : "—"} />
            <Row label="Yangaa fee" value={order.payment_recorded ? formatMoney(order.yangaa_fee ?? 0) : "—"} />
            <Row label="Sent to you" value={order.payment_recorded ? formatMoney(order.store_share ?? 0) : "—"} />
            <Row label="Bank transfer fee" value={order.payout_paid ? formatMoney(order.bank_fee ?? 0) : "—"} />
            <Row label="In your bank" value={order.payout_paid ? formatMoney(order.bank_amount ?? 0) : "—"} />
            <Row label="Supplier cost" value={formatMoney(order.supplier_cost ?? 0)} />
            <Row
              label="Your profit"
              value={formatMoney((order.payment_recorded ? order.store_share ?? 0 : order.total_price) - (order.supplier_cost ?? 0))}
            />
          </div>
        </Card>
        <Card className="p-3 text-[14px] md:p-4 md:text-[15px]">
          <h2 className="font-semibold">Customer</h2>
          <p className="mt-1.5">
            {order.customers?.first_name} {order.customers?.last_name}
          </p>
          <p className="break-all text-muted">{order.email}</p>
        </Card>
        <Card className="p-3 text-[14px] md:p-4 md:text-[15px]">
          <h2 className="font-semibold">Deliver to</h2>
          <p className="mt-1.5 whitespace-pre-line text-muted">
            {order.shipping_address
              ? `${order.shipping_address.address1 ?? ""}\n${order.shipping_address.city ?? ""} ${order.shipping_address.country ?? ""}`
              : "No address yet"}
          </p>
        </Card>
      </div>

      {showMobileActions ? (
        <MobileSave>
          <div className="grid gap-2">
            {unpaid ? <Button onClick={() => void act("mark_paid")}>Mark paid</Button> : null}
            {paidOnline ? (
              <Button variant="secondary" onClick={() => void act("refund")}>
                Refund
              </Button>
            ) : null}
            {toPack ? (
              <Button onClick={() => void act("fulfill")} variant={unpaid ? "secondary" : "primary"}>
                Mark packed
              </Button>
            ) : null}
          </div>
        </MobileSave>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}
