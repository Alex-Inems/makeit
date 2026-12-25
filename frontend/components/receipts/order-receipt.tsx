"use client";

import { formatMoney } from "@/lib/shop/money";
import { methodFromOrder, paymentLabel } from "@/lib/shop/payments";

export type ReceiptOrder = {
  name: string;
  email?: string | null;
  phone?: string | null;
  created_at?: string | null;
  note?: string | null;
  subtotal_price?: number | null;
  total_shipping?: number | null;
  total_tax?: number | null;
  total_price: number;
  financial_status?: string | null;
  fulfillment_status?: string | null;
  shipping_address?: Record<string, string | null> | null;
  order_line_items?: Array<{ id?: string; title: string; quantity: number; price: number }> | null;
  transactions?: Array<{ gateway?: string | null }> | null;
  customers?: { first_name?: string | null; last_name?: string | null } | null;
};

export type ReceiptShop = {
  name: string;
  phone?: string | null;
  email?: string | null;
  city?: string | null;
  currency?: string | null;
};

function when(value?: string | null) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function addressLines(address?: Record<string, string | null> | null) {
  if (!address) return [];
  return [address.address1, address.address2, [address.city, address.province, address.zip].filter(Boolean).join(", "), address.country]
    .map((line) => String(line || "").trim())
    .filter(Boolean);
}

export function OrderReceipt({
  order,
  shop,
  actions = true,
}: {
  order: ReceiptOrder;
  shop: ReceiptShop;
  actions?: boolean;
}) {
  const currency = shop.currency || "NGN";
  const customerName = [order.customers?.first_name, order.customers?.last_name].filter(Boolean).join(" ").trim();
  const payment = paymentLabel(methodFromOrder(order));
  const ship = addressLines(order.shipping_address);
  const subtotal = order.subtotal_price ?? order.order_line_items?.reduce((sum, line) => sum + line.price * line.quantity, 0) ?? order.total_price;
  const shipping = order.total_shipping ?? 0;
  const tax = order.total_tax ?? 0;

  return (
    <div className="receipt">
      {actions ? (
        <div className="receipt-toolbar no-print">
          <button type="button" className="p-btn" onClick={() => window.print()}>
            Print / save PDF
          </button>
        </div>
      ) : null}

      <article className="receipt-sheet">
        <header className="receipt-head">
          <div>
            <p className="receipt-kicker">Receipt</p>
            <h1>{shop.name}</h1>
            <p className="receipt-meta">
              {[shop.city, shop.phone, shop.email].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="receipt-order">
            <p className="receipt-order-name">{order.name}</p>
            {order.created_at ? <p className="receipt-meta">{when(order.created_at)}</p> : null}
          </div>
        </header>

        <section className="receipt-block">
          <h2>Bill to</h2>
          <p>{customerName || order.email || "Customer"}</p>
          {order.email ? <p className="receipt-meta">{order.email}</p> : null}
          {order.phone ? <p className="receipt-meta">{order.phone}</p> : null}
        </section>

        {ship.length ? (
          <section className="receipt-block">
            <h2>Deliver to</h2>
            {ship.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </section>
        ) : null}

        <section className="receipt-block">
          <h2>Items</h2>
          <table className="receipt-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {(order.order_line_items ?? []).map((line, index) => (
                <tr key={line.id || `${line.title}-${index}`}>
                  <td>{line.title}</td>
                  <td>{line.quantity}</td>
                  <td>{formatMoney(line.price * line.quantity, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="receipt-totals">
          <div>
            <span>Items</span>
            <span>{formatMoney(subtotal, currency)}</span>
          </div>
          <div>
            <span>Delivery</span>
            <span>{formatMoney(shipping, currency)}</span>
          </div>
          {tax ? (
            <div>
              <span>Tax</span>
              <span>{formatMoney(tax, currency)}</span>
            </div>
          ) : null}
          <div className="is-total">
            <span>Total</span>
            <span>{formatMoney(order.total_price, currency)}</span>
          </div>
          <div>
            <span>Payment</span>
            <span>{payment}</span>
          </div>
        </section>

        <footer className="receipt-foot">
          <p>Thank you for your order.</p>
          {(order.financial_status || order.fulfillment_status) && (
            <p className="receipt-meta">
              {[order.financial_status, order.fulfillment_status].filter(Boolean).join(" · ")}
            </p>
          )}
        </footer>
      </article>
    </div>
  );
}
