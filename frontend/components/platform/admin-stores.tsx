"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/platform/admin-shell";
import { Avatar, PlanBadge, SearchField } from "@/components/platform/admin-ui";
import type { PlatformAnalytics } from "@/lib/platform/analytics";

export function AdminStores({ data }: { data: PlatformAnalytics }) {
  const [query, setQuery] = useState("");
  const stores = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.storesDirectory;
    return data.storesDirectory.filter((store) =>
      [store.name, store.domain, store.email, store.plan, store.city || ""].some((value) => value.toLowerCase().includes(q)),
    );
  }, [data.storesDirectory, query]);

  return (
    <AdminShell title="Stores" subtitle={`${data.stores.total} stores in the live database`}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#667085]">{stores.length} shown</p>
        <div className="w-full sm:max-w-xs">
          <SearchField value={query} onChange={setQuery} placeholder="Search stores" />
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
        <div className="divide-y divide-[#f2eee8] xl:hidden">
          {stores.map((store) => (
            <article key={store.id} className="space-y-3 px-4 py-4">
              <div className="flex items-start gap-3">
                <Avatar name={store.name} />
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/stores/${store.id}`} className="block truncate font-medium text-[#171c27]">
                    {store.name}
                  </Link>
                  <p className="break-all text-[12px] text-[#667085]">{store.domain}</p>
                  <p className="break-all text-[12px] text-[#667085]">{store.email}</p>
                </div>
                <PlanBadge plan={store.plan} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-[12px] text-[#667085]">
                <p>
                  Visits
                  <span className="mt-0.5 block text-[14px] font-medium text-[#171c27]">{store.visits}</span>
                </p>
                <p>
                  Sales
                  <span className="mt-0.5 block text-[14px] font-medium text-[#171c27]">{store.salesLabel}</span>
                </p>
                <p>
                  Yangaa
                  <span className="mt-0.5 block text-[14px] font-medium text-[#171c27]">{store.earningsLabel}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-[13px] font-medium">
                <Link href={`/admin/stores/${store.id}`} className="text-[#171c27]">
                  View record
                </Link>
                <a href={store.href} target="_blank" rel="noopener noreferrer" className="text-[#ff751f]">
                  Open store
                </a>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto xl:block">
          <table className="min-w-full text-left text-[14px]">
            <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
              <tr>
                <th className="px-5 py-3 font-medium">Store</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium">Visits</th>
                <th className="px-5 py-3 font-medium">Sales</th>
                <th className="px-5 py-3 font-medium">Yangaa</th>
                <th className="px-5 py-3 font-medium">Created</th>
                <th className="px-5 py-3 font-medium">Check</th>
              </tr>
            </thead>
            <tbody>
              {stores.map((store) => (
                <tr key={store.id} className="border-t border-[#f2eee8] hover:bg-[#faf8f5]">
                  <td className="px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={store.name} />
                      <div className="min-w-0">
                        <Link href={`/admin/stores/${store.id}`} className="block truncate font-medium text-[#171c27] hover:text-[#ff751f]">
                          {store.name}
                        </Link>
                        <p className="max-w-[280px] truncate text-[12px] text-[#667085]">
                          {store.domain} · {store.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <PlanBadge plan={store.plan} />
                  </td>
                  <td className="px-5 py-3">{store.visits}</td>
                  <td className="px-5 py-3">{store.salesLabel}</td>
                  <td className="px-5 py-3">{store.earningsLabel}</td>
                  <td className="px-5 py-3 text-[#667085]">{store.createdLabel}</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-col gap-1">
                      <Link href={`/admin/stores/${store.id}`} className="font-medium text-[#171c27] hover:text-[#ff751f]">
                        View record
                      </Link>
                      <a href={store.href} target="_blank" rel="noopener noreferrer" className="font-medium text-[#ff751f]">
                        Open store
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
