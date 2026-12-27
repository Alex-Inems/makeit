"use client";

import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  return (
    <SelarIndex
      title="Disputes"
      titleCount={0}
      resource="orders"
      searchPlaceholder="Search customer, email or reference..."
      emptyText="No records yet. Chargebacks raised against your sales will appear here."
      match={() => false}
      stats={[
        { label: "No. of Chargebacks", value: 0 },
        { label: "Pending Responses", value: 0 },
        { label: "Total at Risk (NGN)", value: "₦0" },
      ]}
      columns={[
        { key: "name", label: "Reference" },
        { key: "email", label: "Customer" },
        { key: "email", label: "Customer Email" },
        { key: "financial_status", label: "Payment Gateway" },
        { key: "total_price", label: "Amount", type: "money" },
        { key: "status", label: "Status", type: "badge" },
        { key: "fulfillment_status", label: "Reason" },
        { key: "created_at", label: "Deadline", type: "date" },
      ]}
    />
  );
}
