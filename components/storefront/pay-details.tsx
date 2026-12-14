"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { type PublicPay, normalizeMethod } from "@/lib/shop/payments";

/** Only bank-transfer account details — other methods need no copy on checkout. */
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
  const [copied, setCopied] = useState(false);

  if (id !== "transfer") return null;

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  if (!pay.account_number) {
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">Bank details will be shared after you place the order.</p>
      </div>
    );
  }

  return (
    <div className="sf-pay-box">
      <dl className="sf-pay-dl">
        <div>
          <dt>Bank</dt>
          <dd>{pay.bank_name || "Bank transfer"}</dd>
        </div>
        {pay.account_name ? (
          <div>
            <dt>Name</dt>
            <dd>{pay.account_name}</dd>
          </div>
        ) : null}
        <div>
          <dt>Number</dt>
          <dd>
            <span className="sf-pay-number">{pay.account_number}</span>
            <button type="button" className="sf-copy" onClick={() => void copy(pay.account_number)}>
              {copied ? "Copied" : "Copy"}
            </button>
          </dd>
        </div>
        {amount ? (
          <div>
            <dt>Amount</dt>
            <dd>
              {formatMoney(amount)}
              {orderName ? <span className="sf-pay-ref"> · ref {orderName}</span> : null}
            </dd>
          </div>
        ) : null}
      </dl>
      {pay.bank_note ? <p className="sf-pay-note">{pay.bank_note}</p> : null}
    </div>
  );
}
