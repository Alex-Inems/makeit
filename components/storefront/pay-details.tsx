"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { type PublicPay, normalizeMethod } from "@/lib/shop/payments";

/** Store payout account — copyable so shoppers know exactly where money goes. */
export function StoreAccountCard({
  pay,
  amount,
  orderName,
  headline = "Send to this account",
}: {
  pay: PublicPay;
  amount?: number;
  orderName?: string;
  headline?: string;
}) {
  const [copied, setCopied] = useState<"number" | "name" | null>(null);

  async function copy(value: string, kind: "number" | "name") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  }

  if (!pay.account_number) {
    return (
      <div className="sf-store-account">
        <p className="sf-store-account-empty">This store has not added a payout account yet.</p>
      </div>
    );
  }

  return (
    <div className="sf-store-account">
      <p className="sf-store-account-kicker">{headline}</p>
      {amount ? (
        <p className="sf-store-account-amount">
          {formatMoney(amount)}
          {orderName ? <span> · {orderName}</span> : null}
        </p>
      ) : null}

      <div className="sf-store-account-rows">
        <div className="sf-store-account-row">
          <span className="sf-store-account-label">Bank</span>
          <span className="sf-store-account-value">{pay.bank_name || "Bank"}</span>
        </div>
        {pay.account_name ? (
          <div className="sf-store-account-row">
            <span className="sf-store-account-label">Account name</span>
            <span className="sf-store-account-value">
              {pay.account_name}
              <button type="button" className="sf-copy" onClick={() => void copy(pay.account_name, "name")}>
                {copied === "name" ? "Copied" : "Copy"}
              </button>
            </span>
          </div>
        ) : null}
        <div className="sf-store-account-row is-number">
          <span className="sf-store-account-label">Account number</span>
          <span className="sf-store-account-value">
            <span className="sf-pay-number">{pay.account_number}</span>
            <button type="button" className="sf-copy" onClick={() => void copy(pay.account_number, "number")}>
              {copied === "number" ? "Copied" : "Copy"}
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}

/** @deprecated Prefer StoreAccountCard on checkout; kept for confirmation when method is transfer. */
export function PayDetails({
  method,
  pay,
  orderName,
  amount,
}: {
  method: string;
  pay: PublicPay;
  orderName?: string;
  amount?: number;
  payHref?: string;
}) {
  const id = normalizeMethod(method);
  if (id !== "transfer") return null;
  return <StoreAccountCard pay={pay} amount={amount} orderName={orderName} />;
}
