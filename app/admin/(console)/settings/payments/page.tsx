"use client";

import { useEffect, useState } from "react";
import { Field, inputClass, areaClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { DEFAULT_BANK_NOTE, parsePayments } from "@/lib/shop/payments";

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
      subtitle="Link your bank. Shoppers pay in Paystack — money settles here."
      stayOnSave
      build={(form, current) => {
        const pay = parsePayments(current.settings.payments);
        const allowTransfer = form.get("allow_transfer") === "on";
        const allowCash = form.get("allow_cash") === "on";
        const publicKey = String(form.get("paystack_public_key") || "").trim();
        const secretKey = String(form.get("paystack_secret_key") || "").trim();
        const paymentLink = String(form.get("payment_link") || "").trim();
        const supported = [
          "card",
          "opay",
          ...(allowTransfer ? (["transfer"] as const) : []),
          ...(allowCash ? (["cash"] as const) : []),
          ...(paymentLink ? (["link"] as const) : []),
        ];
        return {
          settings: {
            ...current.settings,
            payments: {
              ...pay,
              provider: "paystack",
              test_mode: form.get("test_mode") === "on",
              supported,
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
        const dash = current.paystack as PaystackDash | undefined;
        const fee = dash?.platform_fee_percent ?? 2;
        const marketplaceReady = Boolean(
          (current.settings.payments as { marketplace_ready?: boolean } | undefined)?.marketplace_ready,
        );
        const secretConfigured = Boolean(
          (current.settings.payments as { paystack_secret_configured?: boolean } | undefined)
            ?.paystack_secret_configured,
        );
        const allowTransfer = pay.supported.includes("transfer") || pay.supported.length === 0;
        const allowCash = pay.supported.includes("cash") || pay.supported.length === 0;

        return (
          <>
            <div
              className={`rounded-2xl px-4 py-4 text-[13px] ${
                marketplaceReady ? "bg-emerald-50 text-emerald-950" : "bg-[#fff7ed] text-[#9a3412]"
              }`}
            >
              <p className="text-[15px] font-semibold tracking-tight">
                {marketplaceReady ? "Online payments ready" : "Add your payout account"}
              </p>
              <p className="mt-1 opacity-90">
                {marketplaceReady
                  ? `Card, OPay, Pocket, and bank show in Paystack. About ${fee}% stays with the platform.`
                  : "Until this is linked, shoppers won’t see Pay online — only transfer or cash if you allow them."}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <h2 className="text-[15px] font-medium md:text-[13px]">Payout account</h2>
                <p className="mt-1 text-[12px] text-muted">Where sales should settle. Verify, then save.</p>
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
                  <input
                    name="account_name"
                    defaultValue={pay.account_name}
                    className={inputClass}
                    placeholder="As on the account"
                  />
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
            </div>

            <div className="space-y-3 border-t border-black/10 pt-4">
              <div>
                <h2 className="text-[15px] font-medium md:text-[13px]">Also accept</h2>
                <p className="mt-1 text-[12px] text-muted">
                  Card / OPay / Pocket always appear in Paystack when payout is linked. These are extras on checkout.
                </p>
              </div>
              <label className="flex min-h-11 items-start gap-3 py-1 text-[15px] md:text-sm">
                <input type="checkbox" name="allow_transfer" defaultChecked={allowTransfer} className="mt-1" />
                <span>
                  <span className="font-medium">Manual bank transfer</span>
                  <span className="block text-[12px] text-muted">Show your account for shoppers who prefer transfer</span>
                </span>
              </label>
              <label className="flex min-h-11 items-start gap-3 py-1 text-[15px] md:text-sm">
                <input type="checkbox" name="allow_cash" defaultChecked={allowCash} className="mt-1" />
                <span>
                  <span className="font-medium">Pay on delivery</span>
                  <span className="block text-[12px] text-muted">Cash when the order arrives</span>
                </span>
              </label>
              <Field label="Note for manual transfers">
                <textarea name="bank_note" defaultValue={pay.bank_note} className={areaClass} />
              </Field>
            </div>

            <details className="border-t border-black/10 pt-4">
              <summary className="cursor-pointer text-[13px] font-medium text-muted">Advanced</summary>
              <div className="mt-3 space-y-3">
                <p className="text-[12px] text-muted">
                  Orders are marked paid from Paystack’s webhook even if the shopper closes the page. Keep this URL
                  set on the platform Paystack dashboard (Developers → API configuration).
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
            </details>
          </>
        );
      }}
    </SettingsForm>
  );
}
