"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { InstallDashboard } from "@/components/admin/pwa";
import { RotateWords } from "@/components/admin/rotate-words";
import { ShareShop } from "@/components/admin/share-shop";
import { Button, Card } from "@/components/admin/ui";
import { formatMoney } from "@/lib/shop/money";
import { storefrontPath } from "@/lib/shop/url";
import { readDashBoot } from "@/lib/admin/dash-boot";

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
  emailVerification?: { verified: boolean; email: string };
};

type VisitStats = {
  visitsToday?: number;
  uniqueVisitors?: number;
  visitsUnavailable?: boolean;
};

type BalanceSnap = { pending: number; available: number; unavailable?: boolean };

const ROTATE_WORDS = ["products", "orders", "visits"];

export default function AdminHome() {
  const [data, setData] = useState<Bootstrap | null>(null);
  const [visits, setVisits] = useState<VisitStats | null>(null);
  const [balance, setBalance] = useState<BalanceSnap | null>(null);

  useLayoutEffect(() => {
    const cached = readDashBoot();
    if (cached?.bootstrap) setData(cached.bootstrap as Bootstrap);
    if (cached?.analytics?.stats) setVisits(cached.analytics.stats as VisitStats);
    if (cached?.balance?.balance) {
      const snap = cached.balance.balance;
      setBalance({
        pending: Number(snap.pending || 0),
        available: Number(snap.available || 0),
        unavailable: Boolean(snap.unavailable),
      });
    }
  }, []);

  useEffect(() => {
    void fetch("/api/shop/bootstrap")
      .then(async (res) => {
        const json = await res.json();
        if (res.status === 401 || json.error === "Unauthorized") {
          window.location.replace("/dashboard/login");
          return;
        }
        setData(json);
      });
    void fetch("/api/shop/analytics")
      .then((res) => res.json())
      .then((json) => setVisits(json.stats || null))
      .catch(() => undefined);
    void fetch("/api/shop/balance")
      .then((res) => res.json())
      .then((json) => {
        const snap = json.balance || {};
        setBalance({
          pending: Number(snap.pending || 0),
          available: Number(snap.available || 0),
          unavailable: Boolean(snap.unavailable),
        });
      })
      .catch(() => setBalance({ pending: 0, available: 0, unavailable: true }));
  }, []);

  const stats = data?.stats;
  const websiteHref = data?.shop ? storefrontPath(data.shop) : "";
  const toPack = stats?.ordersToFulfill ?? 0;
  const products = stats?.productCount ?? 0;
  const customers = stats?.customerCount ?? 0;
  const needsStore = Boolean(data && !data.shop);

  return (
    <div className="dash-home">
      <div className="dash-hero">
        <div className="min-w-0">
          <p className="dash-eyebrow">Dashboard</p>
          <h1 className="dash-subtitle">
            {data && !products ? (
              "What will you sell first?"
            ) : (
              <>
                <span className="sr-only">Run your shop from here — products, orders, and visits.</span>
                <span aria-hidden="true">
                  Run your shop from here — <RotateWords words={ROTATE_WORDS} />
                </span>
              </>
            )}
          </h1>
        </div>
      </div>

      <section className="dash-need" aria-label="What do you need?">
        <h2 className="dash-need-title">What do you need?</h2>
        <div className="dash-need-grid">
          {!data || websiteHref ? (
            <a
              href={websiteHref || undefined}
              className="dash-need-card"
              aria-disabled={!websiteHref}
              onClick={(event) => {
                if (!websiteHref) event.preventDefault();
              }}
            >
              <img src="/dashboard/see-shop.jpg?v=2" alt="" className="dash-need-image" />
              <span>See shop</span>
            </a>
          ) : null}
          <Link href={needsStore ? "/stores/new" : "/dashboard/products/new"} className="dash-need-card">
            <img src="/dashboard/add-product.jpg?v=2" alt="" className="dash-need-image" />
            <span>{needsStore ? "Create store" : "Add product"}</span>
          </Link>
          <InstallDashboard variant="card" />
        </div>
      </section>

      {needsStore ? (
        <Card className="mb-4 p-4">
          <p className="text-[15px] font-semibold">Create your store</p>
          <p className="mt-1 text-[13px] text-muted">Your account is saved. Add a store when you are ready to sell.</p>
          <div className="mt-3">
            <Button href="/stores/new">Create store</Button>
          </div>
        </Card>
      ) : null}
      {data?.error && data.error !== "Unauthorized" ? <Card className="mb-4 p-4 text-[13px] text-danger">{data.error}</Card> : null}
      {data?.emailVerification && !data.emailVerification.verified ? (
        <Card className="mb-4 p-4">
          <p className="text-[15px] font-semibold">Verify your email to start selling</p>
          <p className="mt-1 text-[13px] text-muted">
            Confirm {data.emailVerification.email || "your email"} so you can publish products. You stay signed in.
          </p>
          <div className="mt-3">
            <Button href="/dashboard/verify-email?from=/dashboard">Verify email</Button>
          </div>
        </Card>
      ) : null}

      <Link href="/dashboard/balance" className="dash-balance">
        <div className="dash-balance-copy">
          <p className="dash-balance-eyebrow">Balance</p>
          <p className="dash-balance-hint">
            {balance?.unavailable
              ? "Ledger not ready yet — amounts show as ₦0 until migration is applied."
              : "Paid, then transferred, then paid out to your bank."}
          </p>
        </div>
        <div className="dash-balance-figures">
          <div>
            <p className="dash-balance-label">Available</p>
            <p className="dash-balance-value">{formatMoney(balance?.available ?? 0)}</p>
          </div>
          <div>
            <p className="dash-balance-label">Pending</p>
            <p className="dash-balance-value is-muted">{formatMoney(balance?.pending ?? 0)}</p>
          </div>
        </div>
      </Link>

      <div className="dash-metrics">
        <Card className="dash-metric">
          <p className="dash-metric-label">Sold</p>
          <p className="dash-metric-value">{stats?.salesLabel ?? "₦0"}</p>
        </Card>
        <Link href="/dashboard/orders" className="dash-metric-link">
          <Card className="dash-metric">
            <p className="dash-metric-label">To pack</p>
            <p className="dash-metric-value">{toPack}</p>
          </Card>
        </Link>
        <Link href="/dashboard/products" className="dash-metric-link">
          <Card className="dash-metric">
            <p className="dash-metric-label">Products</p>
            <p className="dash-metric-value">{products}</p>
          </Card>
        </Link>
        <Link href="/dashboard/analytics" className="dash-metric-link">
          <Card className="dash-metric">
            <p className="dash-metric-label">Visits today</p>
            <p className="dash-metric-value">{visits?.visitsUnavailable ? "—" : (visits?.visitsToday ?? "—")}</p>
          </Card>
        </Link>
        <Link href="/dashboard/customers" className="dash-metric-link">
          <Card className="dash-metric">
            <p className="dash-metric-label">Customers</p>
            <p className="dash-metric-value">{customers}</p>
          </Card>
        </Link>
        <Link href="/dashboard/analytics" className="dash-metric-link">
          <Card className="dash-metric">
            <p className="dash-metric-label">Shoppers</p>
            <p className="dash-metric-value">{visits?.visitsUnavailable ? "—" : (visits?.uniqueVisitors ?? "—")}</p>
          </Card>
        </Link>
      </div>

      <div className="dash-actions">
        <Link href="/dashboard/balance" className="dash-action">
          <strong>Balance</strong>
          <span>Pending 24h for payment issues, then available.</span>
        </Link>
        <Link href="/dashboard/orders" className="dash-action">
          <strong>Orders</strong>
          <span>{toPack ? `${toPack} waiting to pack` : "Tap here when people buy."}</span>
        </Link>
        <Link href="/dashboard/products/new" className="dash-action">
          <strong>Add product</strong>
          <span>Name, photo, price. One save.</span>
        </Link>
        <Link href="/dashboard/online-store" className="dash-action">
          <strong>Website</strong>
          <span>Logo, shop photo, and words.</span>
        </Link>
        <Link href="/dashboard/settings/payments" className="dash-action">
          <strong>Get paid</strong>
          <span>Pay on delivery, transfer, or online checkout.</span>
        </Link>
        <Link href="/dashboard/collections" className="dash-action">
          <strong>Categories</strong>
          <span>Group products for shop filters.</span>
        </Link>
        <Link href="/dashboard/analytics" className="dash-action">
          <strong>Analytics</strong>
          <span>Visits, shoppers, and sales.</span>
        </Link>
      </div>

      <div className="dash-panels">
        <Card className="dash-panel">
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-[15px] font-semibold">Latest orders</h2>
            <Link href="/dashboard/orders" className="text-[13px] text-accent">
              See all
            </Link>
          </div>
          <ul>
            {(data?.recentOrders ?? []).length === 0 ? (
              <li className="px-4 pb-6 text-[13px] text-muted">No orders yet. Share your shop so people can buy.</li>
            ) : (
              (data?.recentOrders ?? []).slice(0, 5).map((order) => (
                <li key={order.id} className="border-t border-line">
                  <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
                    <Link href={`/dashboard/orders/${order.id}`} className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{order.name}</span>
                      <span className="block truncate text-[12px] text-muted">{order.email || "Customer"}</span>
                    </Link>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="font-medium">{formatMoney(order.total_price)}</span>
                      <Link href={`/dashboard/orders/${order.id}/receipt`} className="text-[12px] text-accent">
                        Receipt
                      </Link>
                    </div>
                  </div>
                </li>
              ))
            )}
          </ul>
        </Card>

        {data?.shop && websiteHref ? (
          <Card className="dash-panel p-4">
            <h2 className="mb-3 text-[15px] font-semibold">Share your shop</h2>
            <ShareShop url={websiteHref} name={data.shop.name || "my shop"} title={null} />
          </Card>
        ) : null}
      </div>
    </div>
  );
}
