"use client";

import { useMemo, useState } from "react";
import { AdminShell } from "@/components/platform/admin-shell";
import { Avatar, SearchField } from "@/components/platform/admin-ui";
import type { PlatformAnalytics } from "@/lib/platform/analytics";

export function AdminMerchants({ data }: { data: PlatformAnalytics }) {
  const [query, setQuery] = useState("");
  const merchants = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.allMerchants;
    return data.allMerchants.filter((merchant) =>
      [merchant.name, merchant.email].some((value) => value.toLowerCase().includes(q)),
    );
  }, [data.allMerchants, query]);

  return (
    <AdminShell title="Merchants" subtitle={`${data.users.total} merchant accounts`}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#667085]">{merchants.length} shown</p>
        <div className="w-full sm:max-w-xs">
          <SearchField value={query} onChange={setQuery} placeholder="Search merchants" />
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
        <div className="divide-y divide-[#f2eee8] md:hidden">
          {merchants.map((merchant) => (
            <article key={merchant.id} className="flex items-center gap-3 px-4 py-4">
              <Avatar name={merchant.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-[#171c27]">{merchant.name}</p>
                <p className="break-all text-[12px] text-[#667085]">{merchant.email}</p>
              </div>
              <div className="shrink-0 text-right text-[12px] text-[#667085]">
                <p className="text-[14px] font-medium text-[#171c27]">{merchant.stores}</p>
                <p>{merchant.joinedLabel}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="min-w-full text-left text-[14px]">
            <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
              <tr>
                <th className="px-5 py-3 font-medium">Merchant</th>
                <th className="px-5 py-3 font-medium">Stores</th>
                <th className="px-5 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {merchants.map((merchant) => (
                <tr key={merchant.id} className="border-t border-[#f2eee8] hover:bg-[#faf8f5]">
                  <td className="px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={merchant.name} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#171c27]">{merchant.name}</p>
                        <p className="truncate text-[12px] text-[#667085]">{merchant.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">{merchant.stores}</td>
                  <td className="px-5 py-3 text-[#667085]">{merchant.joinedLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
