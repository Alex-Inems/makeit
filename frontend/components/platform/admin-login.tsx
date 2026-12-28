"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MakeitMark } from "@/components/admin/icons";

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Could not sign in");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-svh place-items-center bg-[#171c27] px-4">
      <form onSubmit={(event) => void onSubmit(event)} className="w-full max-w-sm rounded-3xl border border-white/10 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-center gap-2">
          <MakeitMark />
          <div>
            <p className="text-[13px] font-medium text-[#667085]">Yangaa</p>
            <h1 className="text-[20px] font-semibold tracking-tight text-[#1d2433] sm:text-[22px]">CRM</h1>
          </div>
        </div>
        <p className="mt-3 text-[13px] leading-5 text-[#667085] sm:text-[14px]">Enter the admin password to open the Yangaa CRM.</p>
        <label className="mt-5 block text-[13px] font-medium text-[#1d2433]" htmlFor="admin-password">
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[15px] outline-none focus:border-[#ff751f]"
          required
        />
        {error ? <p className="mt-2 text-[13px] text-[#b42318]">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#ff751f] text-[15px] font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Checking…" : "Open CRM"}
        </button>
      </form>
    </main>
  );
}
