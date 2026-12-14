"use client";

import { useEffect, useState } from "react";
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
  marketplace_ready?: boolean;
  platform_fee_percent?: number;
  developers_url?: string;
  developers_v2_url?: string;
};

type Bank = { name: string; code: string };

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
      {label}: {ok ? "ready" : "needed"}
    </li>
  );
}

export default function Page() {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [resolving, setResolving] = useState(false);
  const [resolveMsg, setResolveMsg] = useState("");

  useEffect(() => {
    void fetch("/api/shop/payments/banks")
      .then((res) => res.json())
      .then((json) => setBanks(Array.isArray(json.banks) ? json.banks : []))
      .catch(() => setBanks([]));
  }, []);

  return (
    <SettingsForm
      title="Get paid"
      subtitle="Customers pay by Card or OPay. Money settles to your bank — the platform keeps a small fee."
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
              provider: "paystack",
              test_mode: form.get("test_mode") === "on",
              supported: supported.length ? supported : ["card", "opay", "transfer", "cash"],
              bank_name: String(form.get("bank_name") || "").trim(),
              account_name: String(form.get("account_name") || "").trim(),
              account_number: String(form.get("account_number") || "").trim(),
              settlement_bank_code: String(form.get("settlement_bank_code") || "").trim(),
              bank_note: String(form.get("bank_note") || "").trim() || DEFAULT_BANK_NOTE,
              paystack_public_key: publicKey,
              paystack_secret_key: secretKey,
              payment_link: paymentLink,
              paystack_subaccount_code: pay.paystack_subaccount_code,
            },
          },
        };
      }}
    >
      {(current) => {
        const pay = parsePayments(current.settings.payments);
        const methods = PAYMENT_METHOD_IDS.filter((id) => id !== "paystack" && id !== "link");
        const dash = current.paystack as PaystackDash | undefined;
        const fee = dash?.platform_fee_percent ?? 5;
        const marketplaceReady = Boolean(
          (current.settings.payments as { marketplace_ready?: boolean } | undefined)?.marketplace_ready,
        );
        const secretConfigured = Boolean(
          (current.settings.payments as { paystack_secret_configured?: boolean } | undefined)
            ?.paystack_secret_configured,
        );

        return (
          <>
            <div className="rounded-md bg-black/[0.03] px-3 py-3 text-[13px]">
              <p className="font-medium">How payouts work</p>
              <p className="mt-1 text-muted">
                Shoppers choose <strong>Card</strong> or <strong>OPay / bank apps</strong>. Paystack settles to your
                account below. The platform keeps about <strong>{fee}%</strong> as a fee.
              </p>
              <ul className="mt-2 space-y-1">
                <StatusDot ok={Boolean(dash?.marketplace_ready)} label="Platform Paystack" />
                <StatusDot ok={marketplaceReady} label="Your payout account linked" />
              </ul>
            </div>

            <fieldset className="space-y-2">
              <legend className="mb-1 block text-[15px] font-medium md:text-[13px]">Accepted methods</legend>
              {methods.map((id) => (
                <label key={id} className="flex min-h-11 items-start gap-3 py-1 text-[15px] md:text-sm">
                  <input
                    type="checkbox"
                    name="supported"
                    value={id}
                    defaultChecked={
                      pay.supported.includes(id) ||
                      (id === "card" && pay.supported.includes("paystack")) ||
                      (id === "opay" && pay.supported.includes("paystack")) ||
                      (id === "cash" && pay.supported.length === 0)
                    }
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium">{paymentLabel(id)}</span>
                    <span className="block text-[12px] text-muted">{paymentHint(id)}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            <div className="space-y-3 border-t border-black/10 pt-4">
              <div>
                <h2 className="text-[15px] font-medium md:text-[13px]">Your payout account</h2>
                <p className="mt-1 text-[12px] text-muted">
                  Bank or wallet where Card / OPay sales should settle. Save to link it for splits.
                </p>
              </div>
              <Field label="Bank">
                <select
                  name="settlement_bank_code"
                  defaultValue={pay.settlement_bank_code}
                  className={inputClass}
                  onChange={(event) => {
                    const code = event.target.value;
                    const bank = banks.find((row) => row.code === code);
                    const nameInput = event.currentTarget.form?.elements.namedItem("bank_name");
                    if (bank && nameInput && nameInput instanceof HTMLInputElement) nameInput.value = bank.name;
                  }}
                >
                  <option value="">Select bank…</option>
                  {banks.map((bank) => (
                    <option key={bank.code} value={bank.code}>
                      {bank.name}
                    </option>
                  ))}
                </select>
              </Field>
              <input type="hidden" name="bank_name" defaultValue={pay.bank_name} />
              <Field label="Account number">
                <input
                  name="account_number"
                  defaultValue={pay.account_number}
                  inputMode="numeric"
                  className={inputClass}
                  placeholder="0123456789"
                />
              </Field>
              <Field label="Account name">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input name="account_name" defaultValue={pay.account_name} className={inputClass} placeholder="As on the account" />
                  <button
                    type="button"
                    className="p-btn p-btn-secondary shrink-0"
                    disabled={resolving}
                    onClick={() => {
                      const form = document.querySelector("form");
                      if (!form) return;
                      const data = new FormData(form);
                      const account_number = String(data.get("account_number") || "").trim();
                      const bank_code = String(data.get("settlement_bank_code") || "").trim();
                      if (!account_number || !bank_code) {
                        setResolveMsg("Pick a bank and enter the account number first.");
                        return;
                      }
                      setResolving(true);
                      setResolveMsg("");
                      void fetch("/api/shop/payments/resolve-account", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ account_number, bank_code }),
                      })
                        .then(async (res) => {
                          const json = await res.json();
                          if (!res.ok) throw new Error(json.error || "Could not verify");
                          const nameInput = form.elements.namedItem("account_name");
                          if (nameInput && nameInput instanceof HTMLInputElement) {
                            nameInput.value = String(json.account_name || "");
                          }
                          setResolveMsg(`Verified: ${json.account_name}`);
                        })
                        .catch((err: Error) => setResolveMsg(err.message))
                        .finally(() => setResolving(false));
                    }}
                  >
                    {resolving ? "Checking…" : "Verify"}
                  </button>
                </div>
              </Field>
              {resolveMsg ? <p className="text-[12px] text-muted">{resolveMsg}</p> : null}
              {marketplaceReady ? (
                <p className="text-[12px] text-accent">Payout account linked. Card and OPay will settle here.</p>
              ) : (
                <p className="text-[12px] text-muted">Save after verifying to link this account for Card / OPay.</p>
              )}
              <Field label="Note for manual bank transfers">
                <textarea name="bank_note" defaultValue={pay.bank_note} className={areaClass} />
              </Field>
            </div>

            <details className="border-t border-black/10 pt-4">
              <summary className="cursor-pointer text-[13px] font-medium text-muted">Advanced / legacy Paystack keys</summary>
              <div className="mt-3 space-y-3">
                <p className="text-[12px] text-muted">
                  Marketplace Card/OPay uses platform keys. Only fill shop keys if you need a private Paystack setup.
                </p>
                {dash?.webhook_url ? <CopyField label="Webhook URL" value={dash.webhook_url} /> : null}
                {dash?.callback_url ? <CopyField label="Callback URL" value={dash.callback_url} /> : null}
                <Field label="Public key (optional override)">
                  <input
                    name="paystack_public_key"
                    defaultValue={pay.paystack_public_key}
                    className={inputClass}
                    placeholder="Leave blank to use platform key"
                    autoComplete="off"
                  />
                </Field>
                <Field label={secretConfigured ? "Secret key (saved — leave blank to keep)" : "Secret key (optional)"}>
                  <input
                    name="paystack_secret_key"
                    type="password"
                    className={inputClass}
                    placeholder="sk_… or rk_…"
                    autoComplete="new-password"
                  />
                </Field>
                <Field label="Payment link (optional)">
                  <input name="payment_link" defaultValue={pay.payment_link} className={inputClass} placeholder="https://paystack.com/pay/…" />
                </Field>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="test_mode" defaultChecked={pay.test_mode} /> Test mode
                </label>
              </div>
            </details>
          </>
        );
      }}
    </SettingsForm>
  );
}
