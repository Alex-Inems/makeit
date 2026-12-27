"use client";

import { useEffect, useState } from "react";
import { SelarIndex } from "@/components/admin/selar-index";

export default function Page() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    void fetch("/api/shop/resources?type=checkouts")
      .then((res) => res.json())
      .then((json) => setCount(Array.isArray(json.rows) ? json.rows.length : 0))
      .catch(() => undefined);
  }, []);

  return (
    <SelarIndex
      title="Abandoned Transactions"
      description="Abandoned transactions happen when a customer entered their details to get one of your product(s) but didn't go all the way (they didn't complete the payment). This can happen because the customer was just 'testing', encountered an issue when paying, or it could just be cold feet. Sometimes customers just need a little extra push, so here are the details."
      resource="checkouts"
      searchPlaceholder="Search..."
      emptyText="No abandoned transactions match these filters."
      stats={[{ label: "No. of Abandoned Sales", value: count }]}
      columns={[
        { key: "checkout_line_items", label: "Product(s)", type: "count" },
        { key: "email", label: "Customer" },
        { key: "token", label: "Reference" },
        { key: "status", label: "Why", type: "badge" },
        { key: "updated_at", label: "Transaction Date", type: "date" },
        { key: "total_price", label: "Total", type: "money" },
      ]}
    />
  );
}
