"use client";

import { SettingsForm } from "@/components/admin/settings-form";

const CURRENCIES = [
  ["NGN", "Nigerian Naira"],
  ["USD", "United States Dollar"],
  ["GBP", "British Pound"],
  ["GHS", "Ghanaian Cedis"],
  ["KES", "Kenyan Shillings"],
  ["ZAR", "South African Rand"],
  ["TZS", "Tanzanian Shilling"],
  ["UGX", "Ugandan Shilling"],
  ["XAF", "Central African CFA"],
  ["XOF", "West African CFA"],
  ["RWF", "Rwandan Franc"],
  ["ZMW", "Zambian Kwacha"],
  ["SLE", "Sierra Leonean Leone"],
];

export default function Page() {
  return (
    <SettingsForm
      title="Store Currency Settings"
      stayOnSave
      saveLabel="Update Settings"
      build={(form, current) => {
        const editable = CURRENCIES.filter(([code]) => form.get(`edit_${code}`) === "on").map(([code]) => code);
        const enabled = CURRENCIES.filter(([code]) => form.get(`show_${code}`) === "on").map(([code]) => code);
        return {
          settings: {
            ...current.settings,
            checkout: {
              ...((current.settings.checkout as object) || {}),
              currencies: { editable, enabled, force_location: form.get("force_location") === "on" },
            },
          },
        };
      }}
    >
      {(current) => {
        const saved = ((current.settings.checkout as { currencies?: { editable?: string[]; enabled?: string[]; force_location?: boolean } } | undefined)
          ?.currencies || {}) as { editable?: string[]; enabled?: string[]; force_location?: boolean };
        return (
          <>
            <h2 className="text-[16px] font-semibold">Custom Editable Currency Settings</h2>
            <p className="text-[13px] text-muted">
              By default, you get to set the NGN amount and Yangaa automatically converts to other currencies on your store. If you&apos;d like to set the amount for other currencies on your add product page, simply check the currencies you&apos;d like to enable
            </p>
            {CURRENCIES.map(([code, name]) => (
              <label key={`edit_${code}`} className="flex items-center gap-2 text-[14px]">
                <input type="checkbox" name={`edit_${code}`} defaultChecked={code === "NGN" || saved.editable?.includes(code)} disabled={code === "NGN"} />
                {code} {name}
              </label>
            ))}
            <p className="text-[13px] text-muted">Your default currency is always enabled.</p>
            <h2 className="text-[16px] font-semibold">Store Currency Settings</h2>
            <p className="text-[13px] text-muted">
              This is the currency shown on your store. By default, all these currencies are enabled on your store, but if you&apos;d like to only enable a few, you can modify this.
            </p>
            {CURRENCIES.map(([code, name]) => (
              <label key={`show_${code}`} className="flex items-center gap-2 text-[14px]">
                <input type="checkbox" name={`show_${code}`} defaultChecked={code === "NGN" || saved.enabled?.includes(code) !== false} disabled={code === "NGN"} />
                {code} {name}
              </label>
            ))}
            <p className="text-[13px] text-muted">Your default currency is always enabled.</p>
            <h2 className="text-[16px] font-semibold">Force location based currency (only)</h2>
            <p className="text-[13px] text-muted">
              This feature lets you disable currency switching on your store, so customers only see and pay in the currency based on their location. E.g. Ghanaians will see GHS by default, Americans will see USD by default, etc. However, you can choose to exclude certain countries from this rule, so they can still switch currencies at checkout.
            </p>
            <p className="text-[13px] text-muted">
              NB: If a customer can&apos;t pay with their location-based currency, they won&apos;t be able to switch to another currency unless their country is excluded.
            </p>
            <label className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" name="force_location" defaultChecked={Boolean(saved.force_location)} />
              Disable Currency Switching
            </label>
          </>
        );
      }}
    </SettingsForm>
  );
}
