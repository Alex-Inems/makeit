"use client";

import { useState } from "react";
import { Field, inputClass, areaClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import {
  DEFAULT_BANK_NOTE,
  PAYMENT_METHOD_IDS,
  parsePayments,
  paymentHint,
  paymentLabel,
} from "@/lib/shop/payments";

type PaystackDash = {
  webhook_url?: string;
  callback_url?: string;
  webhook_secret_configured?: boolean;
  platform_public_configured?: boolean;
  platform_secret_configured?: boolean;
  developers_url?: string;
  developers_v2_url?: string;
};

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium">{label}</span>
        <button
          type="button"
          className="text-[12px] text-accent underline-offset-2 hover:underline"
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <code className="block break-all rounded-md bg-black/[0.04] px-3 py-2 text-[12px]">{value}</code>
    </div>
  );
}

function StatusDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-[13px]">
      <span className={`inline-block size-2 rounded-full ${ok ? "bg-emerald-600" : "bg-amber-500"}`} />
      {label}: {ok ? "configured" : "missing"}
    </li>
  );
}

export default function Page() {
  return (
    <SettingsForm
      title="Get paid"
      subtitle="Offer pay on delivery, bank transfer, Paystack, or a payment link."
      build={(form, current) => {
        const pay = parsePayments(current.settings.payments);
        const supported = form.getAll("supported").map(String);
        const publicKey = String(form.get("paystack_public_key") || "").trim();
        const secretKey = String(form.get("paystack_secret_key") || "").trim();
        const paymentLink = String(form.get("payment_link") || "").trim();
        return {
          settings: {
            ...current.settings,
            payments: {
              ...pay,
              provider: publicKey || paymentLink ? "paystack" : "manual",
              test_mode: form.get("test_mode") === "on",
              supported: supported.length ? supported : ["transfer", "cash"],
              bank_name: String(form.get("bank_name") || "").trim(),
              account_name: String(form.get("account_name") || "").trim(),
              account_number: String(form.get("account_number") || "").trim(),
              bank_note: String(form.get("bank_note") || "").trim() || DEFAULT_BANK_NOTE,
              paystack_public_key: publicKey,
              // Blank keeps the existing secret on the server.
              paystack_secret_key: secretKey,
              payment_link: paymentLink,
            },
          },
        };
      }}
    >
      {(current) => {
        const pay = parsePayments(current.settings.payments);
        const methods = ["cash", ...PAYMENT_METHOD_IDS.filter((id) => id !== "cash")] as (typeof PAYMENT_METHOD_IDS)[number][];
        const dash = current.paystack as PaystackDash | undefined;
        const secretConfigured = Boolean(
          (current.settings.payments as { paystack_secret_configured?: boolean } | undefined)?.paystack_secret_configured,
        );
        return (
          <>
            <fieldset className="space-y-2">
              <legend className="mb-1 block text-[15px] font-medium md:text-[13px]">Accepted methods</legend>
              {methods.map((id) => (
                <label key={id} className="flex min-h-11 items-start gap-3 py-1 text-[15px] md:text-sm">
                  <input
                    type="checkbox"
                    name="supported"
                    value={id}
                    defaultChecked={pay.supported.includes(id) || (id === "cash" && pay.supported.length === 0)}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium">{paymentLabel(id)}</span>
                    <span className="block text-[12px] text-muted">{paymentHint(id)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <Field label="Bank or wallet name">
              <input name="bank_name" defaultValue={pay.bank_name} className={inputClass} placeholder="OPay, GTBank, Moniepoint…" />
            </Field>
            <Field label="Account name">
              <input name="account_name" defaultValue={pay.account_name} className={inputClass} />
            </Field>
            <Field label="Account number">
              <input name="account_number" defaultValue={pay.account_number} inputMode="numeric" className={inputClass} />
            </Field>
            <Field label="Transfer note for customers">
              <textarea name="bank_note" defaultValue={pay.bank_note} className={areaClass} />
            </Field>

            <div className="space-y-3 border-t border-black/10 pt-4">
              <div>
                <h2 className="text-[15px] font-medium md:text-[13px]">Paystack API configuration</h2>
                <p className="mt-1 text-[12px] text-muted">
                  Same fields as Paystack → Developers. Paste keys here or in platform env. Restricted keys (
                  <code className="text-[11px]">rk_</code>) work for verify when they include Transactions Write.
                </p>
              </div>
              {dash ? (
                <ul className="space-y-1.5 rounded-md bg-black/[0.03] px-3 py-3">
                  <StatusDot ok={Boolean(pay.paystack_public_key) || Boolean(dash.platform_public_configured)} label="Public key" />
                  <StatusDot ok={secretConfigured || Boolean(dash.platform_secret_configured)} label="Secret / restricted key" />
                  <StatusDot
                    ok={Boolean(dash.webhook_secret_configured) || secretConfigured || Boolean(dash.platform_secret_configured)}
                    label={
                      dash.webhook_secret_configured
                        ? "Webhook signing secret"
                        : "Webhook auth (verify API — whsec_ optional)"
                    }
                  />
                </ul>
              ) : null}
              <Field label="Public key">
                <input
                  name="paystack_public_key"
                  defaultValue={pay.paystack_public_key}
                  className={inputClass}
                  placeholder="pk_live_… or pk_test_…"
                  autoComplete="off"
                />
              </Field>
              <Field label={secretConfigured ? "Secret key (saved — leave blank to keep)" : "Secret key"}>
                <input
                  name="paystack_secret_key"
                  type="password"
                  className={inputClass}
                  placeholder="sk_… or rk_… (restricted)"
                  autoComplete="new-password"
                />
              </Field>
              {dash?.webhook_url ? <CopyField label="Webhook URL" value={dash.webhook_url} /> : null}
              {dash?.callback_url ? <CopyField label="Callback URL" value={dash.callback_url} /> : null}
              <p className="text-[12px] text-muted">
                In Paystack, set these under{" "}
                <a
                  href={dash?.developers_v2_url || "https://dashboard.paystack.com/v2/settings/developer"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent underline-offset-2 hover:underline"
                >
                  Developers → API configuration
                </a>
                . A webhook signing secret (<code className="text-[11px]">whsec_</code>) is optional — leave{" "}
                <code className="text-[11px]">PAYSTACK_WEBHOOK_SECRET</code> empty if Paystack doesn’t show one; we
                confirm payments with your secret/restricted key instead.
              </p>
              <Field label="Paystack payment link">
                <input
                  name="payment_link"
                  defaultValue={pay.payment_link}
                  className={inputClass}
                  placeholder="https://paystack.com/pay/…"
                />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="test_mode" defaultChecked={pay.test_mode} /> Test mode
              </label>
            </div>
          </>
        );
      }}
    </SettingsForm>
  );
}
