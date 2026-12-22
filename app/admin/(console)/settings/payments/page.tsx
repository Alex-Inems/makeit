"use client";

import { useState } from "react";
import { Field, inputClass, areaClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import { DEFAULT_BANK_NOTE, parsePayments } from "@/lib/shop/payments";

type BachsDash = {
  webhook_url?: string;
  webhook_secret_configured?: boolean;
  platform_key_configured?: boolean;
  marketplace_ready?: boolean;
  platform_fee_percent?: number;
  account_configured?: boolean;
  bank_approved?: boolean;
  payout_schedule_set?: boolean;
  developers_url?: string;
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

export default function Page() {
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState("");

  async function addBank() {
    setLinking(true);
    setLinkError("");
    try {
      const res = await fetch("/api/shop/payments/payout-link", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not open bank setup");
      if (!json.url) throw new Error("Bank setup link is missing");
      window.location.href = String(json.url);
    } catch (error) {
      setLinking(false);
      setLinkError(error instanceof Error ? error.message : "Could not open bank setup");
    }
  }

  return (
    <SettingsForm
      title="Get paid"
      subtitle="Add your bank. Shoppers pay Yangaa — your share settles to this account."
      stayOnSave
      build={(form, current) => {
        const pay = parsePayments(current.settings.payments);
        const allowTransfer = form.get("allow_transfer") === "on";
        const allowCash = form.get("allow_cash") === "on";
        const paymentLink = String(form.get("payment_link") || "").trim();
        const supported = [
          "card",
          "opay",
          "bachs",
          ...(allowTransfer ? (["transfer"] as const) : []),
          ...(allowCash ? (["cash"] as const) : []),
          ...(paymentLink ? (["link"] as const) : []),
        ];
        return {
          settings: {
            ...current.settings,
            payments: {
              ...pay,
              provider: "bachs",
              test_mode: form.get("test_mode") === "on",
              supported,
              bank_name: String(form.get("bank_name") || "").trim(),
              account_name: String(form.get("account_name") || "").trim(),
              account_number: String(form.get("account_number") || "").trim(),
              settlement_bank_code: String(form.get("settlement_bank_code") || "").trim(),
              bank_note: String(form.get("bank_note") || "").trim() || DEFAULT_BANK_NOTE,
              payment_link: paymentLink,
              paystack_public_key: "",
              paystack_secret_key: "",
              paystack_subaccount_code: pay.paystack_subaccount_code,
              bachs_account_id: pay.bachs_account_id,
              bachs_payout_destination_status: pay.bachs_payout_destination_status,
            },
          },
        };
      }}
    >
      {(current) => {
        const pay = parsePayments(current.settings.payments);
        const dash = current.bachs as BachsDash | undefined;
        const fee = dash?.platform_fee_percent ?? 5;
        const marketplaceReady = Boolean(
          dash?.marketplace_ready ||
            (current.settings.payments as { marketplace_ready?: boolean } | undefined)?.marketplace_ready,
        );
        const bankApproved = Boolean(dash?.bank_approved || pay.bachs_payout_destination_status === "approved");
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
                {marketplaceReady ? "Online payments ready" : "Add your payout bank"}
              </p>
              <p className="mt-1 opacity-90">
                {marketplaceReady
                  ? `Shoppers pay on Yangaa checkout. About ${fee}% stays with the platform. Your share pays out as each sale settles.`
                  : "Until a bank is approved, shoppers won’t see Pay online — only transfer or cash if you allow them."}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <h2 className="text-[15px] font-medium md:text-[13px]">Payout bank</h2>
                <p className="mt-1 text-[12px] text-muted">
                  Add the Nigerian bank that should receive payouts. Coming back from the bank page is not enough —
                  we wait until the bank is approved.
                </p>
              </div>
              <p className="text-[13px]">
                {bankApproved
                  ? "Bank approved. Naira payouts go to this destination as each sale settles."
                  : dash?.account_configured
                    ? "Payout account is open. Add a bank to start receiving sales."
                    : dash?.platform_key_configured
                      ? "Opening your payout account…"
                      : "Platform Bachs key is not configured yet."}
              </p>
              <button type="button" className="p-btn p-btn-secondary" disabled={linking} onClick={() => void addBank()}>
                {linking ? "Opening…" : bankApproved ? "Change bank" : "Add your bank"}
              </button>
              {linkError ? <p className="text-[12px] text-danger">{linkError}</p> : null}
            </div>

            <div className="space-y-3 border-t border-black/10 pt-4">
              <div>
                <h2 className="text-[15px] font-medium md:text-[13px]">Manual transfer account</h2>
                <p className="mt-1 text-[12px] text-muted">Shown to shoppers who choose bank transfer at checkout.</p>
              </div>
              <Field label="Bank name">
                <input name="bank_name" defaultValue={pay.bank_name} className={inputClass} placeholder="Guaranty Trust Bank" />
              </Field>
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
                <input name="account_name" defaultValue={pay.account_name} className={inputClass} placeholder="As on the account" />
              </Field>
            </div>

            <div className="space-y-3 border-t border-black/10 pt-4">
              <div>
                <h2 className="text-[15px] font-medium md:text-[13px]">Also accept</h2>
                <p className="mt-1 text-[12px] text-muted">
                  Pay online appears when your bank is approved. These are extras on checkout.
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
              <Field label="Payment link (optional)">
                <input
                  name="payment_link"
                  defaultValue={pay.payment_link}
                  className={inputClass}
                  placeholder="https://…"
                />
              </Field>
            </div>

            <details className="border-t border-black/10 pt-4">
              <summary className="cursor-pointer text-[13px] font-medium text-muted">Advanced</summary>
              <div className="mt-3 space-y-3">
                <p className="text-[12px] text-muted">
                  Orders are marked paid from the Bachs webhook even if the shopper closes the page. Set this URL on the
                  platform Bachs dashboard with event source Connect or all.
                </p>
                {dash?.webhook_url ? <CopyField label="Webhook URL" value={dash.webhook_url} /> : null}
                <p className="text-[12px] text-muted">
                  {dash?.webhook_secret_configured ? "Webhook secret is configured." : "Add BACHS_WEBHOOK_SECRET on the server."}
                </p>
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
