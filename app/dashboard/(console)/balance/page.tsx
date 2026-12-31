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
  const [mode, setMode] = useState<"manual" | "daily">("manual");
  const [available, setAvailable] = useState(0);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");

  function loadWallet() {
    void fetch("/api/shop/payments/payout", { credentials: "same-origin" })
      .then((res) => res.json())
      .then((json) => {
        if (json.mode === "daily" || json.mode === "manual") setMode(json.mode);
        setAvailable(Number(json.available) || 0);
        if (typeof json.bank_approved === "boolean") setBankApproved(json.bank_approved);
        if (typeof json.account_ready === "boolean") setAccountReady(json.account_ready);
      })
      .catch(() => undefined);
  }

  useEffect(() => {
    loadWallet();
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
    setNote(`Payout started. ${formatMoney(json.amount || 0)} is on the way to your bank. The transfer fee is ₦50.`);
    loadWallet();
  }

  return (
    <div>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d2433]">Wallet</h1>
      <p className="mt-1 max-w-2xl text-[14px] leading-6 text-[#667085]">
        Sales stay here until you pay them out. A bank transfer costs ₦50 for the whole amount, not for each sale. Turn on automatic payouts if you want Bachs to send the wallet to your bank once a day.
      </p>
      {error ? <p className="mt-3 text-[14px] text-[#b42318]">{error}</p> : null}
      {note ? <p className="mt-3 text-[14px] text-[#027a48]">{note}</p> : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Figure label="Ready to pay out" value={available} />
        <section className="rounded-2xl border border-[#ece7f2] bg-white px-4 py-4">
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
      </div>
      <button
        type="button"
        disabled={busy === "payout" || available <= 5000}
        onClick={() => void payOut()}
        className="mt-4 inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white disabled:opacity-50"
      >
        {busy === "payout" ? "Paying out…" : "Pay out to bank"}
      </button>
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
