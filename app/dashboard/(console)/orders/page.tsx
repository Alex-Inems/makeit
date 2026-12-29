"use client";

import { useEffect, useState } from "react";
import { SelarIndex } from "@/components/admin/selar-index";

export default function OrdersPage() {
  const [syncNote, setSyncNote] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [count, setCount] = useState(0);
  const [statementOpen, setStatementOpen] = useState(false);
  const [statementNote, setStatementNote] = useState("");

  useEffect(() => {
    void fetch("/api/shop/payments/reconcile", { method: "POST" })
      .then((res) => res.json())
      .then((json) => {
        if (json.fixed > 0) {
          setSyncNote(`Confirmed ${json.fixed} payment${json.fixed === 1 ? "" : "s"} from checkout.`);
          setReloadToken((n) => n + 1);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    void fetch("/api/shop/resources?type=orders")
      .then((res) => res.json())
      .then((json) => setCount(Array.isArray(json.rows) ? json.rows.length : 0))
      .catch(() => undefined);
  }, [reloadToken]);

  return (
    <>
      {syncNote ? (
        <p className="mb-3 rounded-xl bg-[#e8f5e9] px-3 py-2 text-[13px] text-[#1b5e20]">{syncNote}</p>
      ) : null}
      <SelarIndex
        key={reloadToken}
        title="Sales"
        titleCount={count}
        resource="orders"
        searchPlaceholder="Search..."
        emptyText="No sales match these filters."
        extraActions={
          <>
            <button
              type="button"
              className="inline-flex h-11 items-center rounded-xl border border-[#ece7f2] bg-white px-3 text-[14px] font-medium text-[#344054]"
              onClick={() => {
                window.location.href = "/api/shop/resources?type=orders";
              }}
            >
              Export
            </button>
            <button
              type="button"
              className="inline-flex h-11 items-center rounded-xl border border-[#ece7f2] bg-white px-3 text-[14px] font-medium text-[#344054]"
              onClick={() => setStatementOpen(true)}
            >
              Statement
            </button>
          </>
        }
        columns={[
          { key: "name", label: "Product" },
          { key: "email", label: "Customer" },
          { key: "name", label: "Reference" },
          { key: "created_at", label: "Transaction Date", type: "date" },
          { key: "total_price", label: "Revenue", type: "money" },
          { key: "yangaa_fee", label: "Yangaa fee", type: "money" },
          { key: "profit", label: "Your Profit", type: "money" },
          { key: "financial_status", label: "Status", type: "badge" },
        ]}
        rowHref={(row) => `/dashboard/orders/${row.id}`}
      />
      {statementOpen ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-[18px] font-semibold">Sales statement</h2>
            <p className="mt-2 text-[14px] text-[#667085]">
              A PDF of your paid sales and earnings in one currency. It will be sent to your email.
            </p>
            <p className="mt-2 text-[13px] text-[#667085]">
              Free and manually added sales aren&apos;t included. To see every sale, use Export to CSV.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["This year", "Last year", "All time"].map((label) => (
                <button key={label} type="button" className="rounded-full border border-[#ece7f2] px-3 py-1.5 text-[13px]">
                  {label}
                </button>
              ))}
            </div>
            <label className="mt-4 block text-[13px] font-medium">
              Currency
              <select className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3">
                <option>NGN</option>
              </select>
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-[13px] font-medium">
                Start Date
                <input type="date" className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
              </label>
              <label className="text-[13px] font-medium">
                End Date
                <input type="date" className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3" />
              </label>
            </div>
            {statementNote ? <p className="mt-3 text-[13px] text-[#1b5e20]">{statementNote}</p> : null}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="h-10 rounded-xl px-4 text-[14px]" onClick={() => setStatementOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="h-10 rounded-xl bg-[#ff751f] px-4 text-[14px] font-semibold text-white"
                onClick={() => setStatementNote("Statement requested. It will be sent to your email.")}
              >
                Generate
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
