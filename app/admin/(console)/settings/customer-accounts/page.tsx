"use client";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Customer accounts"
      build={(form, current) => ({ settings: { ...current.settings, customer_accounts: { type: String(form.get("type")) } } })}
    >
      <Field label="Account type">
        <select name="type" className={inputClass} defaultValue="legacy">
          <option value="legacy">Legacy</option>
          <option value="new">New customer accounts</option>
          <option value="disabled">Disabled</option>
        </select>
      </Field>
    </SettingsForm>
  );
}
