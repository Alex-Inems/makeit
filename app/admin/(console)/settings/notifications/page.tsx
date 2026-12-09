"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ResourceIndex } from "@/components/admin/resource-index";
import { Card, PageHeader } from "@/components/admin/ui";
import { readJson } from "@/lib/http/json";

type Item = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  read: boolean;
  order_id?: string | null;
};

export default function Page() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    void fetch("/api/shop/notifications")
      .then((res) => readJson(res, { inbox: [] as Item[] }))
      .then((json) => setItems(json.inbox ?? []));
  }, []);

  return (
    <div>
      <PageHeader title="Alerts" subtitle="When a new order comes in." />
      <Card className="mb-4">
        <div className="px-4 py-3">
          <h2 className="text-[15px] font-semibold">Inbox</h2>
          <p className="mt-1 text-[13px] text-muted">New orders show here and in the bell.</p>
        </div>
        <ul>
          {items.length === 0 ? (
            <li className="border-t border-line px-4 py-8 text-center text-[13px] text-muted">
              Notifications appear here when a customer places or receives an order.
            </li>
          ) : (
            items.slice(0, 20).map((item) => (
              <li key={item.id} className="border-t border-line px-4 py-3">
                <p className="text-[13px] font-medium">{item.title}</p>
                <p className="mt-1 text-[12px] text-muted">{item.body}</p>
                {item.order_id ? (
                  <Link href={`/admin/orders/${item.order_id}`} className="mt-2 inline-block text-[12px] text-accent">
                    Open order
                  </Link>
                ) : null}
              </li>
            ))
          )}
        </ul>
      </Card>
      <ResourceIndex
        title="Email alerts"
        subtitle="Optional emails when something happens."
        resource="notifications"
        columns={[
          { key: "name", label: "Alert" },
          { key: "title", label: "Subject" },
          { key: "enabled", label: "On?" },
        ]}
      />
    </div>
  );
}
