"use client";

import { Field, inputClass, areaClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
import {
  DEFAULT_BANK_NOTE,
  PAYMENT_METHOD_IDS,
  parsePayments,
  paymentHint,
  paymentLabel,
} from "@/lib/shop/payments";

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
        const methods = ["cash", ...PAYMENT_METHOD_IDS.filter((id) => id !== "cash")] as typeof PAYMENT_METHOD_IDS[number][];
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
            <Field label="Paystack public key">
              <input
                name="paystack_public_key"
                defaultValue={pay.paystack_public_key}
                className={inputClass}
                placeholder="pk_live_… or pk_test_…"
                autoComplete="off"
              />
            </Field>
            <Field
              label={
                (current.settings.payments as { paystack_secret_configured?: boolean } | undefined)
                  ?.paystack_secret_configured
                  ? "Paystack secret key (saved — leave blank to keep)"
                  : "Paystack secret key"
              }
            >
              <input
                name="paystack_secret_key"
                type="password"
                className={inputClass}
                placeholder="sk_live_… or sk_test_…"
                autoComplete="new-password"
              />
            </Field>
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
          </>
        );
      }}
    </SettingsForm>
  );
}
