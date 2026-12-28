import Link from "next/link";
import { AdminShell } from "@/components/platform/admin-shell";
import { PlanBadge, StatusBadge } from "@/components/platform/admin-ui";
import type { PlatformStoreDetail } from "@/lib/platform/analytics";

export function AdminStore({ store }: { store: PlatformStoreDetail }) {
  return (
    <AdminShell
      title={store.name}
      subtitle={store.domain}
      actions={
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Link href="/admin/stores" className="inline-flex h-10 items-center rounded-full border border-[#e6e0d8] bg-white px-4 text-[13px] font-medium text-[#171c27] sm:text-[14px]">
            All stores
          </Link>
          <a
            href={store.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center rounded-full bg-[#ff751f] px-4 text-[13px] font-semibold text-white sm:text-[14px]"
          >
            Open store
          </a>
        </div>
      }
    >
      <div className="space-y-5">
        <section className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 2xl:grid-cols-4">
          <article className="min-w-0 rounded-2xl border border-[#e6e0d8] bg-white p-4 sm:p-5">
            <p className="text-[12px] text-[#667085] sm:text-[13px]">Paid sales</p>
            <p className="mt-2 break-words text-[22px] font-semibold text-[#171c27] sm:text-[28px]">{store.salesLabel}</p>
            <p className="mt-1 text-[12px] text-[#98a2b3]">
              {store.paidOrders} paid of {store.orders} orders
            </p>
          </article>
          <article className="min-w-0 rounded-2xl border border-[#e6e0d8] bg-white p-4 sm:p-5">
            <p className="text-[12px] text-[#667085] sm:text-[13px]">Yangaa earnings</p>
            <p className="mt-2 break-words text-[22px] font-semibold text-[#171c27] sm:text-[28px]">{store.earningsLabel}</p>
            <p className="mt-1 text-[12px] text-[#98a2b3]">Recorded ledger fees</p>
          </article>
          <article className="min-w-0 rounded-2xl border border-[#e6e0d8] bg-white p-4 sm:p-5">
            <p className="text-[12px] text-[#667085] sm:text-[13px]">Merchant share</p>
            <p className="mt-2 break-words text-[22px] font-semibold text-[#171c27] sm:text-[28px]">{store.merchantShareLabel}</p>
          </article>
          <article className="min-w-0 rounded-2xl border border-[#e6e0d8] bg-white p-4 sm:p-5">
            <p className="text-[12px] text-[#667085] sm:text-[13px]">Visits</p>
            <p className="mt-2 text-[22px] font-semibold text-[#171c27] sm:text-[28px]">{store.visits}</p>
          </article>
        </section>

        <section className="grid gap-3 rounded-2xl border border-[#e6e0d8] bg-white p-4 text-[14px] sm:grid-cols-2 sm:p-5">
          <p className="min-w-0 break-all">
            <span className="block text-[12px] text-[#667085]">Domain</span>
            {store.domain}
          </p>
          <p className="min-w-0 break-all">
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
          <div className="border-b border-[#f2eee8] px-4 py-4 sm:px-5">
            <h2 className="text-[15px] font-semibold text-[#171c27] sm:text-[16px]">Products</h2>
          </div>
          <div className="divide-y divide-[#f2eee8] lg:hidden">
            {store.products.length ? (
              store.products.map((product) => (
                <article key={product.id} className="flex items-start justify-between gap-3 px-4 py-4">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-[#171c27]">{product.title}</p>
                    <p className="break-all text-[12px] text-[#667085]">{product.handle}</p>
                  </div>
                  <StatusBadge status={product.status} />
                </article>
              ))
            ) : (
              <p className="px-4 py-4 text-[14px] text-[#667085]">No products on this store.</p>
            )}
          </div>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full table-fixed text-left text-[14px]">
              <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
                <tr>
                  <th className="px-5 py-2 font-medium">Product</th>
                  <th className="px-5 py-2 font-medium">Handle</th>
                  <th className="w-[120px] px-5 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {store.products.length ? (
                  store.products.map((product) => (
                    <tr key={product.id} className="border-t border-[#f2eee8]">
                      <td className="break-words px-5 py-3">{product.title}</td>
                      <td className="break-all px-5 py-3 text-[#667085]">{product.handle}</td>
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
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
          <div className="border-b border-[#f2eee8] px-4 py-4 sm:px-5">
            <h2 className="text-[15px] font-semibold text-[#171c27] sm:text-[16px]">Orders</h2>
          </div>
          <div className="divide-y divide-[#f2eee8] lg:hidden">
            {store.orderRows.length ? (
              store.orderRows.map((order) => (
                <article key={order.id} className="flex items-start justify-between gap-3 px-4 py-4">
                  <div className="min-w-0">
                    <p className="font-medium text-[#171c27]">{order.name}</p>
                    <p className="break-all text-[12px] text-[#667085]">{order.email || "Guest"}</p>
                    <p className="mt-1 text-[12px] text-[#667085]">{order.createdLabel}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-medium text-[#171c27]">{order.totalLabel}</p>
                    <div className="mt-1">
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <p className="px-4 py-4 text-[14px] text-[#667085]">No orders on this store.</p>
            )}
          </div>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full table-fixed text-left text-[14px]">
              <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
                <tr>
                  <th className="px-5 py-2 font-medium">Order</th>
                  <th className="w-[120px] px-5 py-2 font-medium">Status</th>
                  <th className="w-[120px] px-5 py-2 font-medium">Total</th>
                  <th className="w-[140px] px-5 py-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {store.orderRows.length ? (
                  store.orderRows.map((order) => (
                    <tr key={order.id} className="border-t border-[#f2eee8]">
                      <td className="px-5 py-3">
                        <p className="font-medium">{order.name}</p>
                        <p className="truncate text-[12px] text-[#667085]">{order.email || "Guest"}</p>
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="break-words px-5 py-3">{order.totalLabel}</td>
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
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
