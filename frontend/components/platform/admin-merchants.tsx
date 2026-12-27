"use client";

import { useMemo, useState } from "react";
import { AdminShell } from "@/components/platform/admin-shell";
import { Avatar } from "@/components/platform/admin-ui";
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#667085]">{merchants.length} shown</p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search merchants"
          className="h-10 w-full max-w-xs rounded-full border border-[#e6e0d8] bg-white px-3 text-[14px] outline-none focus:border-[#ff751f]"
        />
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
        <div className="overflow-x-auto">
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
                    <div className="flex items-center gap-3">
                      <Avatar name={merchant.name} />
                      <div>
                        <p className="font-medium text-[#171c27]">{merchant.name}</p>
                        <p className="text-[12px] text-[#667085]">{merchant.email}</p>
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
