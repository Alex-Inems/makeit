"use client";

import { useMemo, useState } from "react";
import { AdminShell } from "@/components/platform/admin-shell";
import { Avatar, SearchField } from "@/components/platform/admin-ui";
type WaitlistLead = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  sells_already: boolean;
  created_at: string;
};

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminWaitlist({ leads }: { leads: WaitlistLead[] }) {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((lead) =>
      [lead.full_name, lead.email, lead.phone].some((value) => value.toLowerCase().includes(q)),
    );
  }, [leads, query]);

  return (
    <AdminShell title="Waitlist" subtitle={`${leads.length} signup${leads.length === 1 ? "" : "s"}`}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#667085]">{rows.length} shown</p>
        <div className="w-full sm:max-w-xs">
          <SearchField value={query} onChange={setQuery} placeholder="Search waitlist" />
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-[14px] text-[#667085]">No waitlist signups yet.</p>
        ) : (
          <>
            <div className="divide-y divide-[#f2eee8] md:hidden">
              {rows.map((lead) => (
                <article key={lead.id} className="flex items-start gap-3 px-4 py-4">
                  <Avatar name={lead.full_name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#171c27]">{lead.full_name}</p>
                    <p className="break-all text-[12px] text-[#667085]">{lead.email}</p>
                    <p className="mt-1 text-[12px] text-[#667085]">{lead.phone.startsWith("0") ? lead.phone : `+${lead.phone}`}</p>
                    <p className="mt-1 text-[12px] text-[#667085]">
                      {lead.sells_already ? "Already sells" : "Launching soon"} · {formatWhen(lead.created_at)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-[14px]">
                <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Name</th>
                    <th className="px-5 py-3 font-medium">Email</th>
                    <th className="px-5 py-3 font-medium">Phone</th>
                    <th className="px-5 py-3 font-medium">Business</th>
                    <th className="px-5 py-3 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((lead) => (
                    <tr key={lead.id} className="border-t border-[#f2eee8] hover:bg-[#faf8f5]">
                      <td className="px-5 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={lead.full_name} />
                          <p className="truncate font-medium text-[#171c27]">{lead.full_name}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[#667085]">{lead.email}</td>
                      <td className="px-5 py-3 text-[#667085]">{lead.phone.startsWith("0") ? lead.phone : `+${lead.phone}`}</td>
                      <td className="px-5 py-3">{lead.sells_already ? "Already sells" : "Launching soon"}</td>
                      <td className="px-5 py-3 text-[#667085]">{formatWhen(lead.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
