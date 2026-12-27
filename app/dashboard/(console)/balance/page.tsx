"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatMoney } from "@/lib/shop/money";

type Entry = {
  id: string;
  order_id: string | null;
  amount_gross: number;
  amount_fee: number;
  amount_net: number;
  status: "pending" | "available" | "reversed";
  available_at: string;
  created_at: string;
  note: string | null;
  payout_status?: string | null;
};

type BalancePayload = {
  balance?: {
    pending: number;
    available: number;
    pending_until: string | null;
    hold_hours: number;
    entries: Entry[];
    unavailable?: boolean;
  };
  error?: string;
};

const TABS = ["Wallet", "Payouts", "Upcoming Payouts", "Withdrawals", "Payout Settings"] as const;
const FEE_KOBO = 5000;

function formatWhen(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function describe(row: Entry) {
  if (row.payout_status === "paid") return "Payout to bank account";
  if (row.status === "reversed") return "Payout reversed";
  if (row.status === "pending") return "Upcoming payout to wallet";
  return "NGN payout to wallet";
}

export default function BalancePage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Wallet");
  const [data, setData] = useState<BalancePayload | null>(null);
  const [bankApproved, setBankApproved] = useState(false);
  const [bankLabel, setBankLabel] = useState("Not configured");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState("");
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    void fetch("/api/shop/balance", { credentials: "same-origin" })
      .then((res) => res.json())
      .then(setData)
      .catch(() => setData({ error: "Could not load balance" }));
    void fetch("/api/shop/settings", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((json) => {
        const payments = json.settings?.payments || {};
        const approved = Boolean(json.bachs?.bank_approved || payments.bachs_payout_destination_status === "approved");
        setBankApproved(approved);
        const bank = [payments.bank_name, payments.account_number, payments.account_name].filter(Boolean).join(" - ");
        setBankLabel(bank || (approved ? "Approved payout account" : "Not configured"));
      })
      .catch(() => undefined);
  }, []);

  const balance = data?.balance;
  const available = balance?.available ?? 0;
  const rows = useMemo(() => {
    const source = balance?.entries || [];
    const query = q.trim().toLowerCase();
    return source.filter((row) => {
      const when = new Date(row.created_at).getTime();
      if (from && when < new Date(from).getTime()) return false;
      if (to && when > new Date(`${to}T23:59:59`).getTime()) return false;
      if (tab === "Upcoming Payouts" && row.status !== "pending") return false;
      if (tab === "Withdrawals" && row.payout_status !== "paid" && row.payout_status !== "failed") return false;
      if (tab === "Payouts" && row.status === "reversed") return false;
      if (!query) return true;
      return describe(row).toLowerCase().includes(query);
    });
  }, [balance?.entries, from, q, tab, to]);

  function exportCsv() {
    const header = ["Currency", "Amount", "Type", "Description", "Date"];
    const lines = rows.map((row) => {
      const debit = row.payout_status === "paid";
      return ["NGN", ((debit ? -row.amount_net : row.amount_net) / 100).toFixed(2), debit ? "debit" : "credit", describe(row), formatWhen(row.created_at)].join(",");
    });
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "yangaa-wallet.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function withdraw() {
    const naira = Number(amount || 0);
    const kobo = Math.round(naira * 100);
    if (!bankApproved) {
      setNotice("Add a payout account before you withdraw.");
      return;
    }
    if (!kobo || kobo + FEE_KOBO > available) {
      setNotice("Error Insufficient balance");
      return;
    }
    setNotice("Your available balance is sent to the payout account. It can take up to 24 hours to show in the bank.");
  }

  return (
    <div>
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`h-11 shrink-0 rounded-full px-4 text-[14px] font-semibold ${
              tab === item ? "bg-[#ff751f] text-white" : "bg-white text-[#344054]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === "Payout Settings" ? <PayoutSettings approved={bankApproved} bankLabel={bankLabel} /> : null}

      {tab !== "Payout Settings" ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">{tab === "Wallet" ? "Wallet" : tab}</h1>
            <div className="flex flex-col items-stretch gap-2 sm:items-end">
              <button
                type="button"
                onClick={() => {
                  setWithdrawOpen(true);
                  setNotice("");
                }}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#5b2a86] px-4 text-[14px] font-semibold text-white"
              >
                Withdraw Funds
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-[#ece7f2] bg-white px-4 text-[14px] font-semibold text-[#1d2433]"
              >
                Generate Statement
              </button>
            </div>
          </div>

          {data?.error ? <p className="mt-3 text-[14px] text-danger">{data.error}</p> : null}
          {balance?.unavailable ? (
            <p className="mt-3 rounded-xl bg-[#fff7ed] px-4 py-3 text-[14px] text-[#9a3412]">Wallet ledger is not ready yet.</p>
          ) : null}
          {notice ? (
            <p className={`mt-3 rounded-xl px-4 py-3 text-[14px] ${notice.startsWith("Error") ? "bg-[#fff1f2] text-[#9f1239]" : "bg-[#ecfdf3] text-[#027a48]"}`}>
              {notice}
            </p>
          ) : null}

          {withdrawOpen ? (
            <section className="mt-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
              <h2 className="text-[18px] font-semibold text-[#1d2433]">Withdraw funds to your account</h2>
              <p className="mt-2 text-[15px] text-[#344054]">
                Withdrawal will be paid to: <span className="font-semibold">{bankLabel}</span>
              </p>
              <p className="mt-2 text-[14px] text-[#667085]">
                NB: Withdrawals might take up to 24 hours to reflect in your bank account/mobile money.
              </p>
              <label className="mt-4 block text-[14px] font-semibold">
                Amount (NGN)
                <input
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  inputMode="decimal"
                  className="mt-1.5 h-12 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]"
                />
              </label>
              <p className="mt-2 text-[14px] text-[#344054]">Withdrawal Fee: {formatMoney(FEE_KOBO)}</p>
              <button type="button" onClick={withdraw} className="mt-4 h-11 rounded-lg bg-[#5b2a86] px-5 text-[14px] font-semibold text-white">
                Withdraw
              </button>
            </section>
          ) : null}

          <section className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#ecfdf3] text-[#12b76a]">
              <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current" aria-hidden>
                <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9Zm2.5-.5a.5.5 0 0 0-.5.5V9h14V7.5a.5.5 0 0 0-.5-.5h-13ZM5 11v5.5a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5V11H5Zm9.2 2.2h3.3v1.6h-3.3v-1.6Z" />
              </svg>
            </span>
            <div className="text-right">
              <p className="text-[22px] font-semibold text-[#1d2433]">{formatMoney(available)}</p>
              <p className="text-[13px] text-[#667085]">Available to withdraw</p>
              {(balance?.pending ?? 0) > 0 ? (
                <p className="text-[13px] text-[#b54708]">{formatMoney(balance?.pending ?? 0)} still pending</p>
              ) : null}
            </div>
          </section>

          <section className="mt-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-4">
            <label className="block text-[14px] font-medium text-[#344054]">
              Search:
              <input value={q} onChange={(event) => setQ(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]" />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-[14px] font-medium text-[#344054]">
                From
                <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]" />
              </label>
              <label className="block text-[14px] font-medium text-[#344054]">
                To
                <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]" />
              </label>
              <label className="block text-[14px] font-medium text-[#344054]">
                Currency
                <select className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]" defaultValue="NGN">
                  <option>All Currencies</option>
                  <option>NGN</option>
                </select>
              </label>
            </div>
            <button type="button" className="text-[14px] font-semibold text-[#ff751f]">
              Filter
            </button>
          </section>

          <div className="mt-3 flex justify-end">
            <button type="button" onClick={exportCsv} className="h-10 rounded-lg bg-[#5b2a86] px-4 text-[13px] font-semibold text-white">
              Export Data in CSV
            </button>
          </div>

          <div className="mt-3 overflow-hidden rounded-2xl border border-[#ece7f2] bg-white">
            {rows.length === 0 ? (
              <p className="px-4 py-10 text-center text-[15px] text-[#667085]">No wallet activity yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[#ece7f2] text-[13px] text-[#667085]">
                      {["Currency", "Amount", "Type", "Description", "Date"].map((label) => (
                        <th key={label} className="px-4 py-3 font-medium">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const debit = row.payout_status === "paid";
                      return (
                        <tr key={row.id} className="border-t border-[#f2f4f7]">
                          <td className="px-4 py-3">NGN</td>
                          <td className={`px-4 py-3 font-semibold ${debit ? "text-[#b42318]" : "text-[#027a48]"}`}>
                            {debit ? "-" : ""}
                            {(row.amount_net / 100).toFixed(2)}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-2 py-1 text-[12px] font-semibold ${debit ? "bg-[#fef3f2] text-[#b42318]" : "bg-[#ecfdf3] text-[#027a48]"}`}>
                              {debit ? "debit" : "credit"}
                            </span>
                          </td>
                          <td className="px-4 py-3">{describe(row)}</td>
                          <td className="px-4 py-3">{formatWhen(row.created_at)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

function PayoutSettings({ approved, bankLabel }: { approved: boolean; bankLabel: string }) {
  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Payout Settings</h1>
      <section className="mt-5 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[16px] font-semibold">General Payout Settings</h2>
        <p className="mt-1 text-[14px] text-[#667085]">Modify your payout settings.</p>
        <p className="mt-4 text-[13px] font-medium">Payout Schedule</p>
        <p className="mt-1 text-[15px]">Manual</p>
        <p className="mt-2 text-[14px] text-[#667085]">
          Payouts settle to your Yangaa wallet. Withdraw them any time from the Wallet tab.
        </p>
      </section>
      <section className="mt-4 rounded-2xl border border-[#ece7f2] bg-white p-5">
        <h2 className="text-[16px] font-semibold">Payout Accounts</h2>
        <p className="mt-1 text-[14px] text-[#667085]">Where we will send you the money.</p>
        <p className="mt-3 text-[15px] font-medium text-[#1d2433]">{approved ? bankLabel : "Not Configured! Choose your country to add a payout account."}</p>
        <Link href="/dashboard/settings/payments" className="mt-4 inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white">
          {approved ? "Change payout account" : "Add payout account"}
        </Link>
      </section>
    </div>
  );
}
