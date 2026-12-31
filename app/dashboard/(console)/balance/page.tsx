"use client";

import { useEffect, useMemo, useState } from "react";
import type { PayoutBankAccount } from "@/components/admin/payout-bank";
import { formatMoney } from "@/lib/shop/money";

type Withdrawal = {
  id: string;
  status: string;
  amount: number;
  fee: number;
  debited: number;
  created_at: string;
  failure_reason: string;
};
type Activity = {
  id: string;
  kind: "sale" | "withdrawal";
  title: string;
  detail: string;
  amount: number;
  status: string;
  created_at: string;
};

function when(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function BalancePage() {
  const [banks, setBanks] = useState<PayoutBankAccount[]>([]);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"manual" | "daily">("manual");
  const [available, setAvailable] = useState(0);
  const [pending, setPending] = useState(0);
  const [reserve, setReserve] = useState(0);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");
  const [paidOut, setPaidOut] = useState(false);
  const [note, setNote] = useState("");

  function loadWallet() {
    void fetch("/api/shop/payments/payout", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((json) => {
        if (json.error) setError(String(json.error));
        if (json.mode === "daily" || json.mode === "manual") setMode(json.mode);
        setAvailable(Number(json.available) || 0);
        setPending(Number(json.pending) || 0);
        setReserve(Number(json.reserve) || 0);
        setBanks(Array.isArray(json.banks) ? json.banks : []);
        setWithdrawals(Array.isArray(json.withdrawals) ? json.withdrawals : []);
        setActivity(Array.isArray(json.activity) ? json.activity : []);
      })
      .catch(() => setError("Could not load the wallet"));
  }

  useEffect(() => {
    loadWallet();
  }, []);

  const currentBank = banks.find((bank) => bank.is_default) || banks[0];
  const visibleActivity = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return activity;
    return activity.filter((row) =>
      [row.title, row.detail, row.status, row.kind, formatMoney(row.amount)].some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [activity, query]);

  async function setAuto(next: "manual" | "daily") {
    setBusy("mode");
    setNote("");
    const res = await fetch("/api/shop/payments/payout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mode", mode: next }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setError(json.error || "Could not update payouts");
      return;
    }
    setMode(next);
    setNote(next === "daily" ? "Automatic payouts are on. Bachs sends the wallet to your bank once a day." : "Automatic payouts are off. The money stays in the wallet until you pay it out.");
  }

  async function payOut() {
    setBusy("payout");
    setNote("");
    const res = await fetch("/api/shop/payments/payout", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "payout" }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setError(json.error || "Could not pay out");
      return;
    }
    setPaidOut(true);
    setNote(`${formatMoney(json.amount || 0)} is on the way to your bank.`);
    loadWallet();
    window.setTimeout(() => setPaidOut(false), 1800);
  }

  async function managePayouts() {
    setBusy("bank");
    setError("");
    const res = await fetch("/api/shop/payments/payout-link", { method: "POST", credentials: "same-origin" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.url) {
      setBusy("");
      setError(json.error || "Could not open payouts");
      return;
    }
    window.location.href = String(json.url);
  }

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Wallet</h1>
      {error ? <p className="mt-3 text-[14px] text-[#b42318]">{error}</p> : null}
      {note ? <p className="mt-3 text-[14px] text-[#027a48]">{note}</p> : null}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={busy === "payout" || paidOut || available <= 5000}
          onClick={() => void payOut()}
          className={`inline-flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-white disabled:opacity-50 ${paidOut ? "bg-[#067647]" : "bg-[#4f46e5]"}`}
        >
          <PlaneIcon />
          {paidOut ? "Sent" : busy === "payout" ? "Sending…" : "Withdraw"}
        </button>
        <button
          type="button"
          disabled={busy === "bank"}
          onClick={() => void managePayouts()}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#f2f4f7] text-[15px] font-semibold text-[#1d2433] disabled:opacity-50"
        >
          <BankIcon />
          {busy === "bank" ? "Opening…" : "Manage payouts"}
        </button>
      </div>
      <section className="mt-4 overflow-hidden rounded-2xl border border-[#ece7f2] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="px-5 pb-4 pt-5">
          <div className="flex items-center gap-2 text-[15px] font-semibold text-[#1d2433]">
            <span className="flex gap-0.5" aria-hidden="true">
              <span className="h-4 w-1.5 rounded-full bg-[#12b76a]" />
              <span className="h-4 w-1.5 rounded-full bg-[#12b76a]" />
            </span>
            NGN
          </div>
          <p className="mt-4 text-[40px] font-semibold leading-none tracking-tight text-[#1d2433]">
            <SplitMoney kobo={available + pending + reserve} hero />
          </p>
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div>
              <p className="text-[13px] text-[#98a2b3]">Available now</p>
              <p className="mt-1 text-[18px] font-semibold text-[#1d2433]">
                <SplitMoney kobo={available} />
              </p>
            </div>
            <div>
              <p className="text-[13px] text-[#98a2b3]">Incoming</p>
              <p className="mt-1 text-[18px] font-semibold text-[#1d2433]">
                <SplitMoney kobo={pending} />
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy === "mode"}
            onClick={() => void setAuto(mode === "daily" ? "manual" : "daily")}
            className="mt-5 flex h-12 w-full items-center justify-between rounded-xl bg-[#f4f5f7] px-3 text-left disabled:opacity-60"
          >
            <span className="flex items-center gap-2 text-[14px] font-medium text-[#1d2433]">
              <RefreshIcon />
              Automatic withdrawals
            </span>
            <span className="text-[14px] text-[#667085]">{mode === "daily" ? "Once a day" : "Not set up"}</span>
          </button>
          <div className="mt-2 flex h-12 items-center justify-between rounded-xl bg-[#f4f5f7] px-3">
            <span className="flex items-center gap-2 text-[14px] font-medium text-[#1d2433]">
              <BellIcon />
              Low balance alert
            </span>
            <span className="text-[14px] text-[#667085]">Not set up</span>
          </div>
          {currentBank ? (
            <p className="mt-3 text-[13px] text-[#667085]">
              {currentBank.bank_name}
              {currentBank.last4 ? ` ···· ${currentBank.last4}` : ""}
            </p>
          ) : null}
        </div>
      </section>
      <h2 className="mt-6 text-[18px] font-semibold text-[#1d2433]">Withdrawals</h2>
      <ul className="mt-3 space-y-3">
        {withdrawals.length ? (
          withdrawals.map((row) => (
            <li key={row.id || row.created_at} className="rounded-2xl border border-[#ece7f2] bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[16px] font-semibold text-[#1d2433]">{formatMoney(row.amount)} to your bank</p>
                  <p className="mt-0.5 text-[13px] text-[#667085]">{when(row.created_at)}</p>
                </div>
                <span className="rounded-full bg-[#f2f4f7] px-2 py-1 text-[12px] font-semibold capitalize text-[#344054]">{row.status}</span>
              </div>
              <p className="mt-2 text-[13px] text-[#667085]">
                Bachs took {formatMoney(row.fee)} for the transfer. {formatMoney(row.debited)} left the wallet.
              </p>
              {row.failure_reason ? <p className="mt-1 text-[13px] text-[#b42318]">{row.failure_reason}</p> : null}
            </li>
          ))
        ) : (
          <li className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-8 text-center text-[14px] text-[#667085]">No withdrawals yet.</li>
        )}
      </ul>
      <section className="mt-6 rounded-[28px] bg-[#1d2433] p-4 text-white">
        <p className="text-[13px] text-white/70">Wallet activity</p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a sale or withdrawal"
          className="mt-3 h-12 w-full rounded-full bg-white px-4 text-[16px] text-[#1d2433] outline-none"
        />
      </section>
      <ul className="mt-3 space-y-2">
        {visibleActivity.length ? (
          visibleActivity.map((row) => (
            <li key={`${row.kind}-${row.id || row.created_at}`} className="flex items-center justify-between gap-3 rounded-2xl bg-[#f7f4ef] px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-[#1d2433]">{row.title}</p>
                <p className="truncate text-[12px] text-[#667085]">
                  {when(row.created_at)} · {row.status}
                </p>
              </div>
              <p className={`shrink-0 text-[15px] font-semibold ${row.kind === "sale" ? "text-[#027a48]" : "text-[#1d2433]"}`}>
                {row.kind === "sale" ? "+" : "−"}
                {formatMoney(row.amount)}
              </p>
            </li>
          ))
        ) : (
          <li className="px-2 py-6 text-center text-[14px] text-[#667085]">{query ? "Nothing matches that search." : "No wallet activity yet."}</li>
        )}
      </ul>
    </div>
  );
}

function SplitMoney({ kobo, hero }: { kobo: number; hero?: boolean }) {
  const negative = kobo < 0;
  const abs = Math.abs(Math.round(kobo));
  const whole = Math.floor(abs / 100).toLocaleString("en-NG");
  const cents = String(abs % 100).padStart(2, "0");
  return (
    <>
      {negative ? "−" : ""}₦{whole}
      <span className={hero ? "text-[#98a2b3]" : ""}>.{cents}</span>
    </>
  );
}

function PlaneIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 12 20 4l-6 16-2.5-6.5L4 12Z" />
    </svg>
  );
}

function BankIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 10h16M6 10v7M10 10v7M14 10v7M18 10v7M3 17h18M12 4 3 10h18L12 4Z" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#667085" strokeWidth="1.8" aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.3-5.7" />
      <path d="M20 4v5h-5" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#667085" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}
