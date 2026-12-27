"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Card, PageHeader, statusTone } from "@/components/admin/ui";
import { formatMoney } from "@/lib/shop/money";
import Link from "next/link";

type Customer = {
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  note: string | null;
  orders_count: number;
  total_spent: number;
  state: string;
  tags: string[];
  customer_addresses: Array<{ address1: string; city: string; country_code: string }>;
  orders: Array<{ id: string; name: string; total_price: number; financial_status: string; created_at: string }>;
};

export default function CustomerDetailPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading customer…</p>}>
      <CustomerDetail />
    </Suspense>
  );
}

function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    void fetch(`/api/shop/customers/${id}`)
      .then((res) => res.json())
      .then((json) => setCustomer(json.customer));
  }, [id]);

  if (!customer) return <p className="text-sm text-muted">Loading customer…</p>;

  return (
    <div>
      <PageHeader title={`${customer.first_name ?? ""} ${customer.last_name ?? ""}`.trim() || customer.email || "Customer"} />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Last order</h2>
          <ul>
            {(customer.orders ?? []).map((order) => (
              <li key={order.id} className="flex justify-between border-b border-line px-4 py-3 text-sm last:border-0">
                <Link href={`/dashboard/orders/${order.id}`} className="text-accent">
                  {order.name}
                </Link>
                <Badge tone={statusTone(order.financial_status)}>{order.financial_status}</Badge>
                <span>{formatMoney(order.total_price)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-4">
          <Card className="p-4 text-sm">
            <p>{customer.email}</p>
            <p className="text-muted">{customer.phone}</p>
            <p className="mt-2">
              {customer.orders_count} orders · {formatMoney(customer.total_spent)} spent
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {(customer.tags ?? []).map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
          </Card>
          <Card className="p-4 text-sm">
            <h2 className="font-semibold">Default address</h2>
            {(customer.customer_addresses ?? []).map((a, i) => (
              <p key={i} className="mt-2 text-muted">
                {a.address1}, {a.city}, {a.country_code}
              </p>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
