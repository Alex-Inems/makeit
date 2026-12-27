"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/platform/admin-shell";
import { Avatar, PlanBadge } from "@/components/platform/admin-ui";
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#667085]">{stores.length} shown</p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search stores"
          className="h-10 w-full max-w-xs rounded-full border border-[#e6e0d8] bg-white px-3 text-[14px] outline-none focus:border-[#ff751f]"
        />
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
        <div className="overflow-x-auto">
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
                    <div className="flex items-center gap-3">
                      <Avatar name={store.name} />
                      <div>
                        <Link href={`/admin/stores/${store.id}`} className="font-medium text-[#171c27] hover:text-[#ff751f]">
                          {store.name}
                        </Link>
                        <p className="text-[12px] text-[#667085]">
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
