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
        title="All Sales"
        subtitle="Every completed purchase from your store is listed here."
        resource="orders"
        searchPlaceholder="Search:"
        columns={[
          { key: "name", label: "Order" },
          { key: "email", label: "Customer" },
          { key: "total_price", label: "Total", type: "money" },
          { key: "financial_status", label: "Status", type: "badge" },
          { key: "fulfillment_status", label: "Fulfillment", type: "badge" },
        ]}
        rowHref={(row) => `/admin/orders/${row.id}`}
        tabs={[
          { id: "All", label: "All" },
          { id: "unfulfilled", label: "To pack" },
          { id: "pending", label: "Waiting to pay" },
        ]}
        emptyTitle="You don’t have any sales yet"
        emptyDescription="When a customer pays for a product, the sale shows here."
      />
    </>
  );
}
