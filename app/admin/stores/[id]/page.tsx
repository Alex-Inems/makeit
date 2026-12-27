import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminLogin } from "@/components/platform/admin-login";
import { AdminShell } from "@/components/platform/admin-shell";
import { PlanBadge, StatusBadge } from "@/components/platform/admin-ui";
import { loadPlatformStore } from "@/lib/platform/analytics";
import { isPlatformAdmin } from "@/lib/platform/session";
import { incomingHost } from "@/lib/shop/url";

export const metadata: Metadata = {
  title: "Yangaa store",
  robots: { index: false, follow: false },
};

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-svh bg-[#f4f1ec]" />}>
      <StoreGate params={params} />
    </Suspense>
  );
}

async function StoreGate({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isPlatformAdmin())) return <AdminLogin />;
  const { id } = await params;
  const store = await loadPlatformStore(id, incomingHost(await headers()));
  if (!store) notFound();

  return (
    <AdminShell
      title={store.name}
      subtitle={store.domain}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/admin/stores" className="hidden h-10 items-center rounded-full border border-[#e6e0d8] bg-white px-4 text-[14px] font-medium text-[#171c27] sm:inline-flex">
            All stores
          </Link>
          <a
            href={store.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center rounded-full bg-[#ff751f] px-4 text-[14px] font-semibold text-white"
          >
            Open store
          </a>
        </div>
      }
    >
      <div className="space-y-5">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-2xl border border-[#e6e0d8] bg-white p-5">
            <p className="text-[13px] text-[#667085]">Paid sales</p>
            <p className="mt-2 text-[28px] font-semibold text-[#171c27]">{store.salesLabel}</p>
            <p className="mt-1 text-[12px] text-[#98a2b3]">
              {store.paidOrders} paid of {store.orders} orders
            </p>
          </article>
          <article className="rounded-2xl border border-[#e6e0d8] bg-white p-5">
            <p className="text-[13px] text-[#667085]">Yangaa earnings</p>
            <p className="mt-2 text-[28px] font-semibold text-[#171c27]">{store.earningsLabel}</p>
            <p className="mt-1 text-[12px] text-[#98a2b3]">Recorded ledger fees</p>
          </article>
          <article className="rounded-2xl border border-[#e6e0d8] bg-white p-5">
            <p className="text-[13px] text-[#667085]">Merchant share</p>
            <p className="mt-2 text-[28px] font-semibold text-[#171c27]">{store.merchantShareLabel}</p>
          </article>
          <article className="rounded-2xl border border-[#e6e0d8] bg-white p-5">
            <p className="text-[13px] text-[#667085]">Visits</p>
            <p className="mt-2 text-[28px] font-semibold text-[#171c27]">{store.visits}</p>
          </article>
        </section>

        <section className="grid gap-3 rounded-2xl border border-[#e6e0d8] bg-white p-5 text-[14px] sm:grid-cols-2">
          <p>
            <span className="block text-[12px] text-[#667085]">Domain</span>
            {store.domain}
          </p>
          <p>
            <span className="block text-[12px] text-[#667085]">Email</span>
            {store.email}
          </p>
          <p>
            <span className="mb-1 block text-[12px] text-[#667085]">Plan</span>
            <PlanBadge plan={store.plan} />
          </p>
          <p>
            <span className="block text-[12px] text-[#667085]">Created</span>
            {store.createdLabel}
          </p>
          {store.city ? (
            <p>
              <span className="block text-[12px] text-[#667085]">City</span>
              {store.city}
            </p>
          ) : null}
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
          <div className="border-b border-[#f2eee8] px-5 py-4">
            <h2 className="text-[16px] font-semibold text-[#171c27]">Products</h2>
          </div>
          <table className="min-w-full text-left text-[14px]">
            <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
              <tr>
                <th className="px-5 py-2 font-medium">Product</th>
                <th className="px-5 py-2 font-medium">Handle</th>
                <th className="px-5 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {store.products.length ? (
                store.products.map((product) => (
                  <tr key={product.id} className="border-t border-[#f2eee8]">
                    <td className="px-5 py-3">{product.title}</td>
                    <td className="px-5 py-3 text-[#667085]">{product.handle}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={product.status} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-5 py-4 text-[#667085]" colSpan={3}>
                    No products on this store.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
          <div className="border-b border-[#f2eee8] px-5 py-4">
            <h2 className="text-[16px] font-semibold text-[#171c27]">Orders</h2>
          </div>
          <table className="min-w-full text-left text-[14px]">
            <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
              <tr>
                <th className="px-5 py-2 font-medium">Order</th>
                <th className="px-5 py-2 font-medium">Status</th>
                <th className="px-5 py-2 font-medium">Total</th>
                <th className="px-5 py-2 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {store.orderRows.length ? (
                store.orderRows.map((order) => (
                  <tr key={order.id} className="border-t border-[#f2eee8]">
                    <td className="px-5 py-3">
                      <p className="font-medium">{order.name}</p>
                      <p className="text-[12px] text-[#667085]">{order.email || "Guest"}</p>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3">{order.totalLabel}</td>
                    <td className="px-5 py-3 text-[#667085]">{order.createdLabel}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-5 py-4 text-[#667085]" colSpan={4}>
                    No orders on this store.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </AdminShell>
  );
}
