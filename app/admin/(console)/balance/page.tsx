"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/admin/ui";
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
  bachs_transfer_id?: string | null;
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
  platform_fee_percent?: number;
  copy?: { pending: string; available: string };
  error?: string;
};

function formatWhen(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function BalancePage() {
  const [data, setData] = useState<BalancePayload | null>(null);

  useEffect(() => {
    void fetch("/api/shop/balance")
      .then((res) => res.json())
      .then(setData)
      .catch(() => setData({ error: "Could not load balance" }));
  }, []);

  const balance = data?.balance;
  const fee = data?.platform_fee_percent ?? 5;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <p className="text-[12px] font-medium uppercase tracking-wide text-muted">Get paid</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Balance</h1>
        <p className="mt-1 text-[14px] text-muted">
          Online sales after the platform fee (~{fee}%). Paid, transferred, and paid out are separate steps.
        </p>
      </div>

      {data?.error ? <Card className="p-4 text-[13px] text-danger">{data.error}</Card> : null}
      {balance?.unavailable ? (
        <Card className="p-4 text-[13px] text-muted">
          Balance ledger is not set up yet. Apply migration <code>0014_shop_balance.sql</code> in Supabase.
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <p className="text-[12px] font-medium text-muted">Pending</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{formatMoney(balance?.pending ?? 0)}</p>
          <p className="mt-2 text-[12px] leading-snug text-muted">
            {data?.copy?.pending ||
              "Pending for 24 hours in case of payment issues. Then it moves to available."}
          </p>
          {balance?.pending_until && (balance.pending ?? 0) > 0 ? (
            <p className="mt-2 text-[12px] font-medium text-accent">
              Next unlock {formatWhen(balance.pending_until)}
            </p>
          ) : null}
        </Card>
        <Card className="p-4">
          <p className="text-[12px] font-medium text-muted">Available</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{formatMoney(balance?.available ?? 0)}</p>
          <p className="mt-2 text-[12px] leading-snug text-muted">
            {data?.copy?.available || "Ready — settled to your payout account on the usual schedule."}
          </p>
          <Link href="/admin/settings/payments" className="mt-3 inline-block text-[13px] font-medium text-accent">
            Payout account
          </Link>
        </Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-[15px] font-semibold">Recent sales</h2>
        </div>
        {!balance?.entries?.length ? (
          <p className="px-4 py-6 text-[13px] text-muted">No online sales in the ledger yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {balance.entries.map((row) => (
              <li key={row.id} className="flex items-start justify-between gap-3 px-4 py-3 text-[13px]">
                <div className="min-w-0">
                  <p className="font-medium">{formatMoney(row.amount_net)}</p>
                  <p className="text-muted">
                    Sale {formatMoney(row.amount_gross)} · fee {formatMoney(row.amount_fee)}
                  </p>
                  <p className="text-[12px] text-muted">
                    {row.status === "pending"
                      ? `Waiting for transfer · ${formatWhen(row.created_at)}`
                      : row.payout_status === "paid"
                        ? `Paid out · ${formatWhen(row.available_at)}`
                        : row.payout_status === "failed"
                          ? "Payout failed — money is back in the balance"
                          : `Transferred · ${formatWhen(row.available_at)}`}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    row.status === "pending"
                      ? "bg-amber-50 text-amber-900"
                      : row.payout_status === "failed"
                        ? "bg-red-50 text-red-900"
                        : "bg-emerald-50 text-emerald-900"
                  }`}
                >
                  {row.status === "pending"
                    ? "Paid"
                    : row.payout_status === "paid"
                      ? "Paid out"
                      : row.payout_status === "failed"
                        ? "Payout failed"
                        : "Transferred"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
