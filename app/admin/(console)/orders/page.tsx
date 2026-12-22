"use client";

import { useEffect, useState } from "react";
import { ResourceIndex } from "@/components/admin/resource-index";

export default function OrdersPage() {
  const [syncNote, setSyncNote] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    // Backup retrieve for pending Bachs checkouts. Webhooks remain the source of truth.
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

  return (
    <>
      {syncNote ? (
        <p className="mb-3 rounded-xl bg-[#e8f5e9] px-3 py-2 text-[13px] text-[#1b5e20]">{syncNote}</p>
      ) : null}
      <ResourceIndex
        key={reloadToken}
        title="Orders"
        subtitle="When someone buys, the order shows here."
        resource="orders"
        columns={[
          { key: "name", label: "Order" },
          { key: "email", label: "Customer" },
          { key: "total_price", label: "Total", type: "money" },
          { key: "financial_status", label: "Paid?", type: "badge" },
          { key: "fulfillment_status", label: "Packed?", type: "badge" },
        ]}
        rowHref={(row) => `/admin/orders/${row.id}`}
        tabs={[
          { id: "All", label: "All" },
          { id: "unfulfilled", label: "To pack" },
          { id: "pending", label: "Waiting to pay" },
        ]}
        emptyTitle="No orders yet"
        emptyDescription="Share your shop. Orders will land here when people buy."
      />
    </>
  );
}
