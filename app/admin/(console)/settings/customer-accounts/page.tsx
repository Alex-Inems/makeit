"use client";

import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export default function Page() {
  return (
    <SettingsForm
      title="Customer accounts"
      subtitle="Let shoppers create accounts so you can see who visits and who buys."
      build={(form, current) => ({
        settings: {
          ...current.settings,
          customer_accounts: { type: String(form.get("type") || "optional") },
        },
      })}
    >
      {(current) => {
        const accounts = (current.settings.customer_accounts || {}) as { type?: string };
        const type = accounts.type === "disabled" ? "disabled" : accounts.type === "required" ? "required" : "optional";
        return (
          <Field label="Accounts">
            <select name="type" className={inputClass} defaultValue={type}>
              <option value="optional">Allow sign up and sign in</option>
              <option value="required">Encourage accounts (shown in shop header)</option>
              <option value="disabled">Turn off customer accounts</option>
            </select>
            <p className="mt-1 text-[12px] text-muted">
              When accounts are on, shoppers can register with email and password. Visits from signed-in shoppers show with their name on Analytics.
            </p>
          </Field>
        );
      }}
    </SettingsForm>
  );
}
