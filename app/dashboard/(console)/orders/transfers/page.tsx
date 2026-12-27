"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  const [ready, setReady] = useState<boolean | null>(null);

  useEffect(() => {
    void fetch("/api/shop/settings")
      .then((res) => res.json())
      .then((json) => {
        const pay = json.settings?.payments || {};
        const supported = Array.isArray(pay.supported) ? pay.supported : [];
        setReady(supported.includes("transfer") || Boolean(pay.account_number));
      })
      .catch(() => setReady(false));
  }, []);

  if (ready === false) {
    return (
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Offline (Bank Transfer) Payments</h1>
        <div className="mt-6 rounded-2xl border border-[#ece7f2] bg-white px-5 py-8">
          <h2 className="text-[18px] font-semibold">Bank Transfer Not Enabled</h2>
          <p className="mt-2 max-w-2xl text-[15px] text-[#667085]">
            Bank transfers are available on paid plans. Upgrade to enable them for your products, then verify your identity.
          </p>
          <Link
            href="/dashboard/settings/billing"
            className="mt-5 inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white"
          >
            Upgrade plan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <SelarIndex
      title="Offline (Bank Transfer) Payments"
      resource="orders"
      searchPlaceholder="Search by buyer name, email address, or phone number"
      emptyText="No bank transfer payments match these filters."
      match={(row) => String(row.financial_status || "") !== "paid" || String(row.status || "").includes("transfer")}
      columns={[
        { key: "name", label: "Product" },
        { key: "total_price", label: "Amount", type: "money" },
        { key: "name", label: "Bank Transfer ID" },
        { key: "created_at", label: "Date and Time", type: "date" },
        { key: "financial_status", label: "Payment Status", type: "badge" },
      ]}
      rowHref={(row) => `/dashboard/orders/${row.id}`}
    />
  );
}
