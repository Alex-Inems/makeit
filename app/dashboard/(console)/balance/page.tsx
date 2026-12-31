"use client";

import { useEffect, useMemo, useState } from "react";
import { PayoutBank } from "@/components/admin/payout-bank";
import { PaymentList, type PaymentRow } from "@/components/admin/payment-list";
import { formatMoney } from "@/lib/shop/money";

export default function BalancePage() {
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [bankApproved, setBankApproved] = useState(false);
  const [accountReady, setAccountReady] = useState(false);
  const [bankLabel, setBankLabel] = useState("your bank");
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/resources?type=orders", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((json) => setRows(Array.isArray(json.rows) ? json.rows : []))
      .catch(() => setError("Could not load payouts"));
    void fetch("/api/shop/settings", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((json) => {
        const payments = json.settings?.payments || {};
        setBankApproved(Boolean(json.bachs?.bank_approved || payments.bachs_payout_destination_status === "approved"));
        setAccountReady(Boolean(json.bachs?.account_configured || payments.bachs_account_id));
        const bank = [payments.bank_name, payments.account_number].filter(Boolean).join(" · ");
        if (bank) setBankLabel(bank);
      })
      .catch(() => undefined);
  }, []);

  const paid = useMemo(() => rows.filter((row) => row.payment_recorded), [rows]);
  const sent = paid.reduce((sum, row) => sum + (row.store_share || 0), 0);
  const fees = paid.reduce((sum, row) => sum + (row.bank_fee || 0), 0);
  const bank = paid.reduce((sum, row) => sum + (row.bank_amount || 0), 0);

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Wallet</h1>
      <p className="mt-1 max-w-2xl text-[14px] leading-6 text-[#667085]">
        Bachs pays each settled sale to the bank you add. There is no manual account and no separate withdrawal. A transfer to a Nigerian bank costs ₦50, taken from that sale.
      </p>
      {error ? <p className="mt-3 text-[14px] text-[#b42318]">{error}</p> : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Figure label="Sent to you" value={sent} />
        <Figure label="Bank fees" value={fees} />
        <Figure label="Reached your bank" value={bank} />
      </div>
      <div className="mt-4">
        <PayoutBank approved={bankApproved} accountReady={accountReady} label={bankLabel} />
      </div>
      <h2 className="mt-6 text-[18px] font-semibold text-[#1d2433]">Payments</h2>
      <div className="mt-3">
        <PaymentList rows={paid} empty="No settled payments yet." />
      </div>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <section className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
      <p className="text-[13px] text-[#667085]">{label}</p>
      <p className="mt-1 text-[24px] font-semibold text-[#1d2433]">{formatMoney(value)}</p>
    </section>
  );
}
