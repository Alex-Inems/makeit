"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { type PublicPay, normalizeMethod } from "@/lib/shop/payments";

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
        <p className="sf-pay-lead">Bank transfer — OPay, Palmpay, Moniepoint, Kuda, and any bank.</p>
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
          <p>The store will share the account or OPay number after you place the order.</p>
        )}
        {amount ? <p>Send {formatMoney(amount)}{orderName ? ` and use ${orderName} as the reference.` : "."}</p> : null}
        <p>{pay.bank_note}</p>
      </div>
    );
  }

  if (id === "paystack") {
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">Paystack — card, bank, USSD, or wallet.</p>
        {payHref ? (
          <a className="sf-cta" href={payHref}>
            Pay now
          </a>
        ) : null}
      </div>
    );
  }

  if (id === "link") {
    const href = payHref || pay.payment_link;
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">Pay with the store’s Paystack payment link.</p>
        {amount ? <p>Amount due: {formatMoney(amount)}.</p> : null}
        {href ? (
          <a className="sf-cta" href={href} rel="noopener noreferrer">
            Pay now
          </a>
        ) : (
          <p>The store will send a payment link after you place the order.</p>
        )}
      </div>
    );
  }

  if (id === "cash") {
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">Pay on delivery.</p>
        <p>Pay the rider or store when your order arrives.</p>
      </div>
    );
  }

  return null;
}
