"use client";

import { useEffect, useMemo, useState } from "react";
import { PayoutBank } from "@/components/admin/payout-bank";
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
const ROYAL = "bg-[#1E3A8A]";

function formatWhen(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function describe(row: Entry) {
  if (row.payout_status === "paid") return "Withdrawal to bank account";
  if (row.payout_status === "failed") return "Withdrawal failed";
  if (row.payout_status === "pending") return "Withdrawal in progress";
  if (row.status === "reversed") return "Sale reversed";
  if (row.status === "pending") return "Sale waiting to clear";
  return "Sale added to wallet";
}

function inDateRange(row: Entry, from: string, to: string) {
  const when = new Date(row.created_at).getTime();
  if (from && when < new Date(from).getTime()) return false;
  if (to && when > new Date(`${to}T23:59:59`).getTime()) return false;
  return true;
}

export default function BalancePage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Wallet");
  const [data, setData] = useState<BalancePayload | null>(null);
  const [bankApproved, setBankApproved] = useState(false);
  const [accountReady, setAccountReady] = useState(false);
  const [bankLabel, setBankLabel] = useState("Not configured");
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
        setAccountReady(Boolean(json.bachs?.account_configured || payments.bachs_account_id));
        const bank = [payments.bank_name, payments.account_number, payments.account_name].filter(Boolean).join(" - ");
        setBankLabel(bank || (approved ? "Approved payout account" : "Not configured"));
      })
      .catch(() => undefined);
  }, []);

  const balance = data?.balance;
  const available = balance?.available ?? 0;
  const pending = balance?.pending ?? 0;
  const entries = balance?.entries || [];

  const walletRows = useMemo(() => {
    const query = q.trim().toLowerCase();
    return entries.filter((row) => {
      if (!inDateRange(row, from, to)) return false;
      if (!query) return true;
      return describe(row).toLowerCase().includes(query);
    });
  }, [entries, from, q, to]);

  const payoutRows = useMemo(
    () => entries.filter((row) => row.status === "available" && row.payout_status !== "paid"),
    [entries],
  );
  const upcomingRows = useMemo(() => entries.filter((row) => row.status === "pending"), [entries]);
  const withdrawalRows = useMemo(
    () => entries.filter((row) => row.payout_status === "paid" || row.payout_status === "failed" || row.payout_status === "pending"),
    [entries],
  );

  function exportCsv(rows: Entry[], filename: string) {
    const header = ["Currency", "Amount", "Type", "Description", "Date"];
    const lines = rows.map((row) => {
      const debit = row.payout_status === "paid";
      return ["NGN", ((debit ? -row.amount_net : row.amount_net) / 100).toFixed(2), debit ? "debit" : "credit", describe(row), formatWhen(row.created_at)].join(",");
    });
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function openTab(next: (typeof TABS)[number]) {
    setTab(next);
  }

  return (
    <div>
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => openTab(item)}
            className={`h-11 shrink-0 rounded-full px-4 text-[14px] font-semibold ${
              tab === item ? "bg-[#ff751f] text-white" : "bg-white text-[#344054]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {data?.error ? <p className="mb-3 text-[14px] text-danger">{data.error}</p> : null}
      {balance?.unavailable ? (
        <p className="mb-3 rounded-xl bg-[#fff7ed] px-4 py-3 text-[14px] text-[#9a3412]">Wallet ledger is not ready yet.</p>
      ) : null}

      {tab === "Wallet" ? (
        <WalletTab
          available={available}
          pending={pending}
          holdHours={balance?.hold_hours ?? 24}
          rows={walletRows}
          q={q}
          from={from}
          to={to}
          onQuery={setQ}
          onFrom={setFrom}
          onTo={setTo}
          onPayouts={() => openTab("Payout Settings")}
          onExport={() => exportCsv(walletRows, "yangaa-wallet.csv")}
        />
      ) : null}

      {tab === "Payouts" ? (
        <PayoutsTab
          rows={payoutRows}
          total={payoutRows.reduce((sum, row) => sum + row.amount_net, 0)}
          onExport={() => exportCsv(payoutRows, "yangaa-payouts.csv")}
        />
      ) : null}

      {tab === "Upcoming Payouts" ? (
        <UpcomingTab
          rows={upcomingRows}
          pending={pending}
          pendingUntil={balance?.pending_until ?? null}
          holdHours={balance?.hold_hours ?? 24}
        />
      ) : null}

      {tab === "Withdrawals" ? (
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Withdrawals</h1>
          <p className="mt-1 text-[14px] text-[#667085]">Bachs pays settled sales to the bank you add. There is no separate withdrawal button.</p>
          <div className="mt-4">
            <PayoutBank approved={bankApproved} accountReady={accountReady} label={bankLabel} />
          </div>
          <h2 className="mt-6 text-[18px] font-semibold text-[#1d2433]">Payout history</h2>
          <ActivityTable rows={withdrawalRows} empty="No bank payouts yet." />
        </div>
      ) : null}

      {tab === "Payout Settings" ? (
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Payout Settings</h1>
          <p className="mt-1 mb-4 text-[14px] text-[#667085]">The bank on your Bachs payout account receives settled sales.</p>
          <PayoutBank approved={bankApproved} accountReady={accountReady} label={bankLabel} />
        </div>
      ) : null}
    </div>
  );
}

function WalletTab({
  available,
  pending,
  holdHours,
  rows,
  q,
  from,
  to,
  onQuery,
  onFrom,
  onTo,
  onPayouts,
  onExport,
}: {
  available: number;
  pending: number;
  holdHours: number;
  rows: Entry[];
  q: string;
  from: string;
  to: string;
  onQuery: (value: string) => void;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  onPayouts: () => void;
  onExport: () => void;
}) {
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Wallet</h1>
          <p className="mt-1 text-[14px] text-[#667085]">Settled sales and what is still waiting. Payouts go to the bank you add on Bachs.</p>
        </div>
        <button type="button" onClick={onPayouts} className={`inline-flex h-11 items-center justify-center rounded-lg ${ROYAL} px-4 text-[14px] font-semibold text-white`}>
          Payout account
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <section className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
          <p className="text-[13px] text-[#667085]">Settled</p>
          <p className="mt-1 text-[26px] font-semibold text-[#1d2433]">{formatMoney(available)}</p>
        </section>
        <section className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
          <p className="text-[13px] text-[#667085]">Pending for {holdHours}h</p>
          <p className="mt-1 text-[26px] font-semibold text-[#b54708]">{formatMoney(pending)}</p>
        </section>
      </div>

      <section className="mt-4 space-y-3 rounded-2xl border border-[#ece7f2] bg-white p-4">
        <label className="block text-[14px] font-medium text-[#344054]">
          Search wallet activity
          <input value={q} onChange={(event) => onQuery(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-[14px] font-medium text-[#344054]">
            From
            <input type="date" value={from} onChange={(event) => onFrom(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]" />
          </label>
          <label className="block text-[14px] font-medium text-[#344054]">
            To
            <input type="date" value={to} onChange={(event) => onTo(event.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#ece7f2] px-3 text-[16px]" />
          </label>
        </div>
      </section>

      <div className="mt-3 flex justify-end">
        <button type="button" onClick={onExport} className={`h-10 rounded-lg ${ROYAL} px-4 text-[13px] font-semibold text-white`}>
          Export wallet CSV
        </button>
      </div>

      <ActivityTable rows={rows} empty="No wallet activity yet." />
    </div>
  );
}

function PayoutsTab({ rows, total, onExport }: { rows: Entry[]; total: number; onExport: () => void }) {
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Payouts</h1>
          <p className="mt-1 text-[14px] text-[#667085]">Sales that have cleared. Once your bank is set up, Bachs pays them out as each sale settles.</p>
        </div>
        <button type="button" onClick={onExport} className={`inline-flex h-11 items-center justify-center rounded-lg ${ROYAL} px-4 text-[14px] font-semibold text-white`}>
          Export payouts
        </button>
      </div>
      <section className="mt-4 rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
        <p className="text-[13px] text-[#667085]">Cleared sales</p>
        <p className="mt-1 text-[26px] font-semibold text-[#1d2433]">{formatMoney(total)}</p>
      </section>
      <ActivityTable rows={rows} empty="No settled payouts yet." dateLabel="Cleared" dateValue={(row) => row.available_at} />
    </div>
  );
}

function UpcomingTab({
  rows,
  pending,
  pendingUntil,
  holdHours,
}: {
  rows: Entry[];
  pending: number;
  pendingUntil: string | null;
  holdHours: number;
}) {
  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Upcoming Payouts</h1>
      <p className="mt-1 text-[14px] text-[#667085]">Paid sales stay here for {holdHours} hours, then count as settled.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <section className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
          <p className="text-[13px] text-[#667085]">Waiting to clear</p>
          <p className="mt-1 text-[26px] font-semibold text-[#b54708]">{formatMoney(pending)}</p>
        </section>
        <section className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
          <p className="text-[13px] text-[#667085]">Next release</p>
          <p className="mt-1 text-[20px] font-semibold text-[#1d2433]">{pendingUntil ? formatWhen(pendingUntil) : "None scheduled"}</p>
        </section>
      </div>
      <ActivityTable rows={rows} empty="No upcoming payouts." dateLabel="Available" dateValue={(row) => row.available_at} />
    </div>
  );
}

function ActivityTable({
  rows,
  empty,
  dateLabel = "Date",
  dateValue,
}: {
  rows: Entry[];
  empty: string;
  dateLabel?: string;
  dateValue?: (row: Entry) => string;
}) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-[#ece7f2] bg-white">
      {rows.length === 0 ? (
        <p className="px-4 py-10 text-center text-[15px] text-[#667085]">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#ece7f2] text-[13px] text-[#667085]">
                {["Amount", "Type", "Description", dateLabel].map((label) => (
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
                    <td className={`px-4 py-3 font-semibold ${debit ? "text-[#b42318]" : "text-[#027a48]"}`}>
                      {debit ? "-" : ""}
                      {formatMoney(row.amount_net)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-1 text-[12px] font-semibold ${debit ? "bg-[#fef3f2] text-[#b42318]" : "bg-[#ecfdf3] text-[#027a48]"}`}>
                        {debit ? "debit" : "credit"}
                      </span>
                    </td>
                    <td className="px-4 py-3">{describe(row)}</td>
                    <td className="px-4 py-3">{formatWhen(dateValue ? dateValue(row) : row.created_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

