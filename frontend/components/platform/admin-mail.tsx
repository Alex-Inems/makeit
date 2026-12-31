"use client";

import { useState } from "react";
import { AdminShell } from "@/components/platform/admin-shell";

type Template = {
  id: string;
  name: string;
  hint: string;
  subject: string;
  body: string;
};

export function AdminMail({ templates, ready }: { templates: Template[]; ready: boolean }) {
  const [rows, setRows] = useState(templates);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(ready ? "" : "Run database/migrations/0023_platform_mail_templates.sql, then save.");

  function update(id: string, patch: Partial<Template>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  async function save(row: Template) {
    setBusy(row.id);
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/mail", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, subject: row.subject, body: row.body }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setError(json.error || "Could not save");
      return;
    }
    setNotice(`${row.name} saved.`);
  }

  return (
    <AdminShell title="Automatic emails" subtitle="Yangaa's own messages, and the wording shops use until they write their own.">
      {notice ? <p className="mb-4 text-[14px] text-[#027a48]">{notice}</p> : null}
      {error ? <p className="mb-4 text-[14px] text-[#b42318]">{error}</p> : null}
      <div className="grid gap-4">
        {rows.map((row) => (
          <form
            key={row.id}
            onSubmit={(event) => {
              event.preventDefault();
              void save(row);
            }}
            className="rounded-2xl border border-[#ece7f2] bg-white p-5"
          >
            <h2 className="text-[16px] font-semibold text-[#1d2433]">{row.name}</h2>
            <p className="mt-1 text-[13px] text-[#667085]">{row.hint}</p>
            <label className="mt-4 block text-[13px] font-medium text-[#344054]">
              Subject
              <input
                value={row.subject}
                onChange={(event) => update(row.id, { subject: event.target.value })}
                className="mt-1 h-11 w-full rounded-xl border border-[#e4e7ec] px-3 text-[14px]"
              />
            </label>
            <label className="mt-3 block text-[13px] font-medium text-[#344054]">
              Message
              <textarea
                value={row.body}
                onChange={(event) => update(row.id, { body: event.target.value })}
                rows={6}
                className="mt-1 w-full rounded-xl border border-[#e4e7ec] px-3 py-2 text-[14px]"
              />
            </label>
            <button type="submit" disabled={busy === row.id} className="mt-3 h-10 rounded-xl bg-[#ff751f] px-4 text-[14px] font-semibold text-white">
              {busy === row.id ? "Saving…" : "Save"}
            </button>
          </form>
        ))}
      </div>
    </AdminShell>
  );
}
