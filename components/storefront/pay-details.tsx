"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { type PublicPay, isPaystackCheckoutMethod, normalizeMethod, type PaymentMethodId } from "@/lib/shop/payments";

export function PayDetails({
  method,
  pay,
  orderName,
  amount,
  payHref,
}: {
  method: string;
  pay: PublicPay;
  orderName?: string;
  amount?: number;
  payHref?: string;
}) {
  const id = normalizeMethod(method);
  const [copied, setCopied] = useState(false);

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  if (id === "transfer") {
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">Transfer to this account</p>
        {pay.account_number ? (
          <dl className="sf-pay-dl">
            <div>
              <dt>Bank / wallet</dt>
              <dd>{pay.bank_name || "Bank transfer"}</dd>
            </div>
            {pay.account_name ? (
              <div>
                <dt>Account name</dt>
                <dd>{pay.account_name}</dd>
              </div>
            ) : null}
            <div>
              <dt>Account number</dt>
              <dd>
                <span>{pay.account_number}</span>
                <button type="button" className="sf-copy" onClick={() => void copy(pay.account_number)}>
                  {copied ? "Copied" : "Copy"}
                </button>
              </dd>
            </div>
          </dl>
        ) : (
          <p>The store will share the account after you place the order.</p>
        )}
        {amount ? (
          <p>
            Send {formatMoney(amount)}
            {orderName ? ` · use ${orderName} as reference` : ""}.
          </p>
        ) : null}
        {pay.bank_note ? <p className="sf-meta">{pay.bank_note}</p> : null}
      </div>
    );
  }

  if (id && isPaystackCheckoutMethod(id as PaymentMethodId)) {
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">Pay online</p>
        <p className="sf-meta">Card, OPay, Pocket, and bank — choose inside Paystack.</p>
        {payHref ? (
          <a className="sf-cta" href={payHref}>
            Pay now
          </a>
        ) : null}
      </div>
    );
  }

  if (id === "link") {
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">Open the store’s payment link to finish.</p>
        {payHref ? (
          <a className="sf-cta" href={payHref}>
            Open payment link
          </a>
        ) : null}
      </div>
    );
  }

  if (id === "cash") {
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">Pay when your order arrives</p>
        {amount ? <p>Have {formatMoney(amount)} ready.</p> : null}
      </div>
    );
  }

  return null;
}
