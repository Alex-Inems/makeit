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

  if (id && isPaystackCheckoutMethod(id as PaymentMethodId)) {
    const masked =
      pay.account_number && pay.account_number.length > 4
        ? `••••${pay.account_number.slice(-4)}`
        : pay.account_number;
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">
          {id === "card" ? "Pay with card" : id === "opay" ? "Pay with OPay or bank apps" : "Pay securely online"}
        </p>
        {pay.marketplace && (pay.account_name || pay.bank_name || masked) ? (
          <dl className="sf-pay-dl">
            <div>
              <dt>Paid to store</dt>
              <dd>{pay.account_name || pay.bank_name || "This store"}</dd>
            </div>
            {pay.bank_name ? (
              <div>
                <dt>Bank</dt>
                <dd>{pay.bank_name}</dd>
              </div>
            ) : null}
            {masked ? (
              <div>
                <dt>Account</dt>
                <dd>{masked}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        {pay.marketplace && pay.platform_fee_percent > 0 ? (
          <p className="sf-meta">A small platform fee ({pay.platform_fee_percent}%) is included in processing.</p>
        ) : null}
        {payHref ? (
          <a className="sf-cta" href={payHref}>
            Pay now
          </a>
        ) : (
          <p>You’ll confirm payment on the next screen.</p>
        )}
      </div>
    );
  }

  if (id === "link") {
    return (
      <div className="sf-pay-box">
        <p className="sf-pay-lead">You’ll open the store’s payment link to finish paying.</p>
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
        <p className="sf-pay-lead">Pay when your order arrives.</p>
        {amount ? <p>Have {formatMoney(amount)} ready for the rider or pickup.</p> : null}
      </div>
    );
  }

  return null;
}
