"use client";

import { useState } from "react";

export type PayoutBankAccount = {
  bank_name: string;
  account_name: string;
  last4: string;
  status: string;
  is_default: boolean;
};

export function PayoutBank({
  banks,
  accountReady,
}: {
  banks: PayoutBankAccount[];
  accountReady: boolean;
}) {
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState("");
  const current = banks.find((bank) => bank.is_default) || banks[0];

  async function openBank() {
    setLinking(true);
    setError("");
    try {
      const res = await fetch("/api/shop/payments/payout-link", { method: "POST", credentials: "same-origin" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not open bank setup");
      if (!json.url) throw new Error("Bank setup link is missing");
      window.location.href = String(json.url);
    } catch (err) {
      setLinking(false);
      setError(err instanceof Error ? err.message : "Could not open bank setup");
    }
  }

  return (
    <section className="rounded-2xl border border-[#ece7f2] bg-white p-5">
      <h2 className="text-[16px] font-semibold text-[#1d2433]">{current ? "Payout bank" : "Set up your payout account"}</h2>
      {current ? (
        <div className="mt-3">
          <p className="text-[18px] font-semibold text-[#1d2433]">
            {current.bank_name}
            {current.last4 ? ` ···· ${current.last4}` : ""}
          </p>
          {current.account_name ? <p className="mt-1 text-[14px] text-[#344054]">{current.account_name}</p> : null}
          <p className="mt-1 text-[13px] capitalize text-[#667085]">{current.status || "saved"} on Bachs</p>
        </div>
      ) : (
        <p className="mt-2 text-[14px] text-[#667085]">
          {accountReady
            ? "Your payout account is open. Add the Nigerian bank that should receive the money."
            : "Add the Nigerian bank that should receive your share. This opens a secure Bachs page."}
        </p>
      )}
      {banks.length > 1 ? (
        <ul className="mt-3 space-y-1 text-[13px] text-[#667085]">
          {banks
            .filter((bank) => bank !== current)
            .map((bank) => (
              <li key={`${bank.bank_name}-${bank.last4}`}>
                {bank.bank_name}
                {bank.last4 ? ` ···· ${bank.last4}` : ""}
              </li>
            ))}
        </ul>
      ) : null}
      <button
        type="button"
        disabled={linking}
        onClick={() => void openBank()}
        className={`mt-4 inline-flex h-9 items-center rounded-md px-3.5 text-[13px] font-medium text-white disabled:opacity-60 ${current ? "bg-[#1d2433]" : "bg-[#ff751f]"}`}
      >
        {linking ? "Opening…" : current ? "Change bank" : "Set up payout account"}
      </button>
      {error ? <p className="mt-2 text-[13px] text-[#b42318]">{error}</p> : null}
    </section>
  );
}
