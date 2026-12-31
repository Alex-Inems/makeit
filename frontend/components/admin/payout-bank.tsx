"use client";

import { useState } from "react";

export function PayoutBank({
  approved,
  accountReady,
  label,
}: {
  approved: boolean;
  accountReady: boolean;
  label: string;
}) {
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState("");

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
      <h2 className="text-[16px] font-semibold text-[#1d2433]">{approved ? "Payout bank" : "Set up your payout account"}</h2>
      <p className="mt-2 text-[14px] text-[#667085]">
        {approved
          ? `Settled sales are paid to ${label}. Bachs sends each sale on its own, and the bank transfer costs ₦50.`
          : accountReady
            ? "Your payout account is open. Add the Nigerian bank that should receive the money."
            : "Add the Nigerian bank that should receive your share. This opens a secure Bachs page."}
      </p>
      <button
        type="button"
        disabled={linking}
        onClick={() => void openBank()}
        className="mt-4 inline-flex h-11 items-center rounded-full bg-[#ff751f] px-5 text-[15px] font-semibold text-white disabled:opacity-60"
      >
        {linking ? "Opening…" : approved ? "Change bank" : "Set up payout account"}
      </button>
      {error ? <p className="mt-2 text-[13px] text-[#b42318]">{error}</p> : null}
    </section>
  );
}
