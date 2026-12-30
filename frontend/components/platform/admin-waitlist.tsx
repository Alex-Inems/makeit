"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/platform/admin-shell";
import { Avatar, SearchField } from "@/components/platform/admin-ui";

type WaitlistLead = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  sells_already: boolean;
  message_sent: boolean;
  message_sent_at: string | null;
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

function phoneLabel(phone: string) {
  return phone.startsWith("0") ? phone : `+${phone}`;
}

function SentBadge({ sent }: { sent: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
        sent ? "bg-[#ecfdf3] text-[#027a48]" : "bg-[#f2f4f7] text-[#667085]"
      }`}
    >
      {sent ? "Message sent" : "Not sent"}
    </span>
  );
}

export function AdminWaitlist({ leads: initialLeads }: { leads: WaitlistLead[] }) {
  const router = useRouter();
  const [leads, setLeads] = useState(initialLeads);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<"delete" | "sent" | "unsent" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((lead) =>
      [lead.full_name, lead.email, lead.phone].some((value) => value.toLowerCase().includes(q)),
    );
  }, [leads, query]);

  const visibleIds = rows.map((lead) => lead.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));
  const selectedLeads = leads.filter((lead) => selected.includes(lead.id));
  const sentCount = leads.filter((lead) => lead.message_sent).length;

  function toggle(id: string) {
    setConfirmDelete(false);
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function toggleVisible() {
    setConfirmDelete(false);
    setSelected((current) => {
      if (allVisibleSelected) return current.filter((id) => !visibleIds.includes(id));
      return [...new Set([...current, ...visibleIds])];
    });
  }

  async function run(action: "delete" | "sent" | "unsent") {
    if (!selected.length || busy) return;
    setError("");
    setBusy(action);
    try {
      const res = await fetch("/api/admin/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids: selected }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; leads?: WaitlistLead[] };
      if (!res.ok) {
        setError(json.error || "Could not update the waitlist.");
        return;
      }
      if (Array.isArray(json.leads)) setLeads(json.leads);
      setSelected([]);
      setConfirmDelete(false);
      router.refresh();
    } catch {
      setError("Could not update the waitlist. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AdminShell
      title="Waitlist"
      subtitle={`${leads.length} signup${leads.length === 1 ? "" : "s"} · ${sentCount} messaged`}
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-[#667085]">{rows.length} shown</p>
        <div className="w-full sm:max-w-xs">
          <SearchField value={query} onChange={setQuery} placeholder="Search waitlist" />
        </div>
      </div>
      {selected.length ? (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-[#e6e0d8] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] font-medium text-[#171c27]">{selected.length} selected</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => void run("sent")}
              className="h-9 rounded-full bg-[#171c27] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
            >
              {busy === "sent" ? "Saving…" : "Mark message sent"}
            </button>
            {selectedLeads.some((lead) => lead.message_sent) ? (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => void run("unsent")}
                className="h-9 rounded-full border border-[#e6e0d8] px-4 text-[13px] font-semibold text-[#344054] disabled:opacity-60"
              >
                {busy === "unsent" ? "Saving…" : "Mark as not sent"}
              </button>
            ) : null}
            {confirmDelete ? (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => void run("delete")}
                className="h-9 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
              >
                {busy === "delete" ? "Deleting…" : `Delete ${selected.length}`}
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => setConfirmDelete(true)}
                className="h-9 rounded-full border border-[#fecdca] px-4 text-[13px] font-semibold text-[#b42318] disabled:opacity-60"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => {
                setSelected([]);
                setConfirmDelete(false);
              }}
              className="h-9 rounded-full px-3 text-[13px] font-medium text-[#667085]"
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}
      {error ? (
        <p className="mb-4 rounded-2xl border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-[13px] font-medium text-[#b42318]" role="alert">
          {error}
        </p>
      ) : null}
      <div className="overflow-hidden rounded-2xl border border-[#e6e0d8] bg-white">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-[14px] text-[#667085]">No waitlist signups yet.</p>
        ) : (
          <>
            <div className="divide-y divide-[#f2eee8] md:hidden">
              <label className="flex items-center gap-3 px-4 py-3 text-[13px] font-medium text-[#667085]">
                <input type="checkbox" checked={allVisibleSelected} onChange={toggleVisible} className="h-4 w-4 accent-[#ff751f]" />
                Select shown
              </label>
              {rows.map((lead) => (
                <article key={lead.id} className="flex items-start gap-3 px-4 py-4">
                  <input
                    type="checkbox"
                    checked={selected.includes(lead.id)}
                    onChange={() => toggle(lead.id)}
                    aria-label={`Select ${lead.full_name}`}
                    className="mt-2 h-4 w-4 accent-[#ff751f]"
                  />
                  <Avatar name={lead.full_name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#171c27]">{lead.full_name}</p>
                    <p className="break-all text-[12px] text-[#667085]">{lead.email}</p>
                    <p className="mt-1 text-[12px] text-[#667085]">{phoneLabel(lead.phone)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <SentBadge sent={lead.message_sent} />
                      <p className="text-[12px] text-[#667085]">
                        {lead.sells_already ? "Already sells" : "Launching soon"} · {formatWhen(lead.created_at)}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-[14px]">
                <thead className="bg-[#faf8f5] text-[12px] uppercase tracking-wide text-[#667085]">
                  <tr>
                    <th className="w-12 px-5 py-3 font-medium">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleVisible}
                        aria-label="Select shown signups"
                        className="h-4 w-4 accent-[#ff751f]"
                      />
                    </th>
                    <th className="px-5 py-3 font-medium">Name</th>
                    <th className="px-5 py-3 font-medium">Email</th>
                    <th className="px-5 py-3 font-medium">Phone</th>
                    <th className="px-5 py-3 font-medium">Business</th>
                    <th className="px-5 py-3 font-medium">Message</th>
                    <th className="px-5 py-3 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((lead) => (
                    <tr key={lead.id} className="border-t border-[#f2eee8] hover:bg-[#faf8f5]">
                      <td className="px-5 py-3">
                        <input
                          type="checkbox"
                          checked={selected.includes(lead.id)}
                          onChange={() => toggle(lead.id)}
                          aria-label={`Select ${lead.full_name}`}
                          className="h-4 w-4 accent-[#ff751f]"
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={lead.full_name} />
                          <p className="truncate font-medium text-[#171c27]">{lead.full_name}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-[#667085]">{lead.email}</td>
                      <td className="px-5 py-3 text-[#667085]">{phoneLabel(lead.phone)}</td>
                      <td className="px-5 py-3">{lead.sells_already ? "Already sells" : "Launching soon"}</td>
                      <td className="px-5 py-3">
                        <SentBadge sent={lead.message_sent} />
                      </td>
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
