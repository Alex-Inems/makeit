"use client";

import { useEffect, useMemo, useState } from "react";
import { PaymentList, type PaymentRow } from "@/components/admin/payment-list";

const TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "To pack" },
  { id: "fulfilled", label: "Packed" },
] as const;

export default function Page() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    void fetch("/api/shop/resources?type=orders")
      .then((res) => res.json())
      .then((json) => setRows(Array.isArray(json.rows) ? json.rows : []))
      .catch(() => undefined);
  }, []);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((row) => {
      const paid = String(row.financial_status || "").toLowerCase() === "paid";
      if (tab === "pending" && !(paid && row.fulfillment_status !== "fulfilled")) return false;
      if (tab === "fulfilled" && row.fulfillment_status !== "fulfilled") return false;
      if (!needle) return true;
      return [row.name, row.email, row.product_title, row.customers?.first_name, row.customers?.last_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [q, rows, tab]);

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Orders</h1>
      <p className="mt-1 max-w-2xl text-[14px] leading-6 text-[#667085]">
        The same payments as Sales, with packing status. The wallet amount is this store’s share. Open an order to mark it packed.
      </p>
      <div className="mt-4 flex gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-10 rounded-full px-4 text-[14px] font-semibold ${tab === item.id ? "text-[#ff751f]" : "text-[#344054]"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <label className="mt-3 block text-[14px] font-medium text-[#344054]">
        Search orders
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Product, order, or customer"
          className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]"
        />
      </label>
      <div className="mt-4">
        <PaymentList rows={visible} empty="No orders match." pack={tab !== "all"} />
      </div>
    </div>
  );
}
