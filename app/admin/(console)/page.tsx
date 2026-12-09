"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Button, Card, statusTone } from "@/components/admin/ui";
import { formatMoney } from "@/lib/shop/money";
import { storefrontPath } from "@/lib/shop/url";

type Bootstrap = {
  shop?: { name: string; plan: string; city: string | null; currency: string; myshopify_domain?: string; primary_domain?: string | null };
  account?: { first_name: string | null; email: string };
  stats?: {
    productCount: number;
    customerCount: number;
    openCheckouts: number;
    ordersToFulfill: number;
    salesLabel: string;
    fulfillLabel: string;
  };
  recentOrders?: Array<{
    id: string;
    name: string;
    email: string;
    total_price: number;
    financial_status: string;
    fulfillment_status: string;
  }>;
  error?: string;
};

export default function AdminHome() {
  const [data, setData] = useState<Bootstrap | null>(null);
  const [hello, setHello] = useState("Welcome");

  useEffect(() => {
    void fetch("/api/shop/bootstrap")
      .then((res) => res.json())
      .then(setData);
    const hour = new Date().getHours();
    setHello(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);

  const stats = data?.stats;
  const name = data?.account?.first_name || data?.shop?.name || "there";
  const websiteHref = data?.shop ? storefrontPath(data.shop) : "/store";

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-[20px] font-semibold break-words">
          {hello}, {name}
        </h1>
        <Button href={websiteHref} variant="secondary">
          View your store
        </Button>
      </div>
      {data?.error ? <Card className="mb-4 p-4 text-[13px] text-danger">{data.error}</Card> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total sales" value={stats?.salesLabel ?? "₦0.00"} />
        <Stat label="Orders to fulfill" value={stats ? String(stats.ordersToFulfill) : "0"} hint={stats?.fulfillLabel} href="/admin/orders" />
        <Stat label="Products" value={stats ? String(stats.productCount) : "0"} href="/admin/products" />
        <Stat label="Customers" value={stats ? String(stats.customerCount) : "0"} href="/admin/customers" />
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-[1.4fr_.8fr]">
        <Card>
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-[13px] font-semibold">Orders</h2>
            <Link href="/admin/orders" className="text-[13px] text-accent">
              View all
            </Link>
          </div>
          <ul>
            {(data?.recentOrders ?? []).length === 0 ? (
              <li className="px-4 py-10 text-center text-[13px] text-muted">Orders will show here after checkout.</li>
            ) : (
              (data?.recentOrders ?? []).map((order) => (
                <li key={order.id} className="flex flex-col gap-2 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex items-center justify-between gap-3 sm:contents">
                    <Link href={`/admin/orders/${order.id}`} className="font-medium text-accent sm:w-16">
                      {order.name}
                    </Link>
                    <span className="sm:w-24 sm:text-right">{formatMoney(order.total_price)}</span>
                  </div>
                  <span className="truncate text-muted sm:flex-1">{order.email}</span>
                  <span className="flex flex-wrap gap-2">
                    <Badge tone={statusTone(order.financial_status)}>{order.financial_status}</Badge>
                    <Badge tone={statusTone(order.fulfillment_status)}>{order.fulfillment_status}</Badge>
                  </span>
                </li>
              ))
            )}
          </ul>
        </Card>
        <Card className="p-4">
          <h2 className="text-[13px] font-semibold">Setup guide</h2>
          <p className="mt-1 text-[12px] text-muted">Use this personalized guide to get your store ready for customers.</p>
          <ol className="mt-3 space-y-2 text-[13px]">
            {[
              ["Add products", "/admin/products"],
              ["Customize your website", "/admin/online-store/themes"],
              ["Set up payments", "/admin/settings/payments"],
              ["Set shipping rates", "/admin/settings/shipping"],
              ["Place a test order", websiteHref],
            ].map(([label, href]) => (
              <li key={label} className="flex items-center gap-2 rounded-lg bg-[#f7f7f7] px-3 py-2">
                <span className="grid h-4 w-4 place-items-center rounded-full border border-[#8a8a8a] text-[10px]" />
                <Link href={href} className="text-accent">
                  {label}
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const inner = (
    <div className="p-4">
      <p className="metric-label inline">{label}</p>
      <p className="mt-2 text-[22px] font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-[12px] text-muted">{hint}</p> : null}
    </div>
  );
  return href ? (
    <Link href={href}>
      <Card>{inner}</Card>
    </Link>
  ) : (
    <Card>{inner}</Card>
  );
}
