"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InstallDashboard } from "@/components/admin/pwa";
import { ShareShop } from "@/components/admin/share-shop";
import { Button, Card } from "@/components/admin/ui";
import { formatMoney } from "@/lib/shop/money";
import { storefrontPath } from "@/lib/shop/url";

type Bootstrap = {
  shop?: { name: string; plan: string; city: string | null; currency: string; shop_domain?: string; primary_domain?: string | null };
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

  useEffect(() => {
    void fetch("/api/shop/bootstrap")
      .then((res) => res.json())
      .then(setData);
  }, []);

  const stats = data?.stats;
  const name = data?.account?.first_name || data?.shop?.name || "there";
  const websiteHref = data?.shop ? storefrontPath(data.shop) : "";
  const toPack = stats?.ordersToFulfill ?? 0;
  const products = stats?.productCount ?? 0;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight break-words md:text-[24px]">Hi, {name}</h1>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <InstallDashboard />
          {websiteHref ? (
            <Button href={websiteHref} variant="secondary">
              See shop
            </Button>
          ) : null}
        </div>
      </div>
      {data?.error ? <Card className="mb-4 p-4 text-[13px] text-danger">{data.error}</Card> : null}

      <div className="dash-actions">
        <Link href="/admin/products/new" className="dash-action">
          <strong>Add product</strong>
          <span>Name, photo, price. One save.</span>
        </Link>
        <Link href="/admin/orders" className="dash-action">
          <strong>Orders</strong>
          <span>{toPack ? `${toPack} to pack` : "When people buy, they show here."}</span>
        </Link>
        <Link href="/admin/online-store" className="dash-action">
          <strong>Website</strong>
          <span>Logo, shop photo, and words.</span>
        </Link>
        <Link href="/admin/settings/payments" className="dash-action">
          <strong>Get paid</strong>
          <span>Pay on delivery, transfer, or Paystack.</span>
        </Link>
        <Link href="/admin/collections" className="dash-action">
          <strong>Categories</strong>
          <span>Group products for shop filters.</span>
        </Link>
        <Link href="/admin/analytics" className="dash-action">
          <strong>Analytics</strong>
          <span>Visits, shoppers, and sales.</span>
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Card className="p-4">
          <p className="text-[13px] text-muted">Sold</p>
          <p className="mt-1 text-[22px] font-semibold">{stats?.salesLabel ?? "₦0"}</p>
        </Card>
        <Link href="/admin/products">
          <Card className="p-4">
            <p className="text-[13px] text-muted">In your shop</p>
            <p className="mt-1 text-[22px] font-semibold">{products} {products === 1 ? "item" : "items"}</p>
          </Card>
        </Link>
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-[15px] font-semibold">Latest orders</h2>
          <Link href="/admin/orders" className="text-[13px] text-accent">
            See all
          </Link>
        </div>
        <ul>
          {(data?.recentOrders ?? []).length === 0 ? (
            <li className="px-4 pb-6 text-[13px] text-muted">No orders yet. Share your shop so people can buy.</li>
          ) : (
            (data?.recentOrders ?? []).slice(0, 5).map((order) => (
              <li key={order.id} className="border-t border-line">
                <Link href={`/admin/orders/${order.id}`} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
                  <span>
                    <span className="block font-medium">{order.name}</span>
                    <span className="text-[12px] text-muted">{order.email || "Customer"}</span>
                  </span>
                  <span className="font-medium">{formatMoney(order.total_price)}</span>
                </Link>
              </li>
            ))
          )}
        </ul>
      </Card>

      {data?.shop && websiteHref ? (
        <Card className="mt-4 p-4">
          <ShareShop url={websiteHref} name={data.shop.name || "my shop"} />
        </Card>
      ) : null}
    </div>
  );
}
