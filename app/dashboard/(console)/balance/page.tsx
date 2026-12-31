"use client";

import { useEffect, useMemo, useState } from "react";
import { PayoutBank, type PayoutBankAccount } from "@/components/admin/payout-bank";
import { formatMoney } from "@/lib/shop/money";

type Upcoming = { date: string; amount: number };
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
  const [accountReady, setAccountReady] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"manual" | "daily">("manual");
  const [available, setAvailable] = useState(0);
  const [pending, setPending] = useState(0);
  const [reserve, setReserve] = useState(0);
  const [upcoming, setUpcoming] = useState<Upcoming[]>([]);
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
        setUpcoming(Array.isArray(json.upcoming) ? json.upcoming : []);
        setBanks(Array.isArray(json.banks) ? json.banks : []);
        setWithdrawals(Array.isArray(json.withdrawals) ? json.withdrawals : []);
        setActivity(Array.isArray(json.activity) ? json.activity : []);
        if (typeof json.account_ready === "boolean") setAccountReady(json.account_ready);
      })
      .catch(() => setError("Could not load the wallet"));
  }

  useEffect(() => {
    loadWallet();
  }, []);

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

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Wallet</h1>
      <p className="mt-1 max-w-2xl text-[14px] leading-6 text-[#667085]">
        These figures come from Bachs for this store. Sales stay in the wallet until you pay them out. A bank transfer costs ₦50 once for the whole amount.
      </p>
      {error ? <p className="mt-3 text-[14px] text-[#b42318]">{error}</p> : null}
      {note ? <p className="mt-3 text-[14px] text-[#027a48]">{note}</p> : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Figure label="Available" value={available} hint="What Bachs can pay out now. This is not your sales total." />
        <Figure label="Upcoming" value={pending} />
        {reserve > 0 ? <Figure label="Held in reserve" value={reserve} /> : null}
      </div>
      <section className="mt-4 rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
        <h2 className="text-[16px] font-semibold text-[#1d2433]">Upcoming</h2>
        {upcoming.length ? (
          <ul className="mt-3 space-y-2">
            {upcoming.map((row) => (
              <li key={`${row.date}-${row.amount}`} className="flex items-center justify-between text-[14px]">
                <span className="text-[#667085]">{row.date ? when(row.date) : "Waiting to settle"}</span>
                <span className="font-semibold text-[#1d2433]">{formatMoney(row.amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[14px] leading-6 text-[#667085]">
            {pending > 0
              ? `${formatMoney(pending)} is still settling and is not ready to pay out yet.`
              : "Nothing is waiting. Naira sales are ready in the wallet as soon as the customer pays."}
          </p>
        )}
      </section>
      <section className="mt-4 rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
        <p className="text-[13px] text-[#667085]">Automatic payouts</p>
        <p className="mt-1 text-[16px] font-semibold text-[#1d2433]">{mode === "daily" ? "On, once a day" : "Off"}</p>
        <button
          type="button"
          disabled={busy === "mode"}
          onClick={() => void setAuto(mode === "daily" ? "manual" : "daily")}
          className="mt-3 h-10 rounded-full border border-[#ece7f2] px-4 text-[14px] font-semibold text-[#344054]"
        >
          {mode === "daily" ? "Turn off" : "Turn on"}
        </button>
      </section>
      <button
        type="button"
        disabled={busy === "payout" || paidOut || available <= 5000}
        onClick={() => void payOut()}
        className={`mt-4 inline-flex h-9 items-center rounded-md px-3.5 text-[13px] font-medium text-white disabled:opacity-50 ${paidOut ? "bg-[#067647]" : "bg-[#d92d20]"}`}
      >
        {paidOut ? "Sent" : busy === "payout" ? "Sending…" : "Pay out to bank"}
      </button>
      <div className="mt-4">
        <PayoutBank banks={banks} accountReady={accountReady} />
      </div>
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

function Figure({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <section className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
      <p className="text-[13px] text-[#667085]">{label}</p>
      <p className="mt-1 text-[24px] font-semibold text-[#1d2433]">{formatMoney(value)}</p>
      {hint ? <p className="mt-1 text-[12px] leading-5 text-[#667085]">{hint}</p> : null}
    </section>
  );
}
