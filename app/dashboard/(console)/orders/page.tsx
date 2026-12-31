"use client";

import { useEffect, useMemo, useState } from "react";
import { PaymentList, type PaymentRow } from "@/components/admin/payment-list";

export default function OrdersPage() {
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [q, setQ] = useState("");
  const [syncNote, setSyncNote] = useState("");

  useEffect(() => {
    void fetch("/api/shop/payments/reconcile", { method: "POST" })
      .then((res) => res.json())
      .then((json) => {
        if (json.fixed > 0) setSyncNote(`Confirmed ${json.fixed} payment${json.fixed === 1 ? "" : "s"} from checkout.`);
      })
      .catch(() => undefined);
    void fetch("/api/shop/resources?type=orders")
      .then((res) => res.json())
      .then((json) => setRows(Array.isArray(json.rows) ? json.rows : []))
      .catch(() => undefined);
  }, []);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
      [row.name, row.email, row.product_title, row.customers?.first_name, row.customers?.last_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [q, rows]);

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Sales</h1>
      <p className="mt-1 max-w-2xl text-[14px] leading-6 text-[#667085]">
        Each card is one payment. It shows the product price, what the customer paid, Yangaa’s fee, the amount Bachs sent you, and what reached your bank after the ₦50 transfer fee.
      </p>
      {syncNote ? <p className="mt-3 rounded-xl bg-[#e8f5e9] px-3 py-2 text-[13px] text-[#1b5e20]">{syncNote}</p> : null}
      <label className="mt-4 block text-[14px] font-medium text-[#344054]">
        Search sales
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Product, order, or customer"
          className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]"
        />
      </label>
      <div className="mt-4">
        <PaymentList rows={visible} empty="No sales yet." />
      </div>
    </div>
  );
}
