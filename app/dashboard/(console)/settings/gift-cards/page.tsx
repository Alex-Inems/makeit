"use client";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Gift cards"
      build={(form, current) => ({ settings: { ...current.settings, gift_cards: { expiry_months: Number(form.get("expiry_months") || 0) } } })}
    >
      <Field label="Expire after (months, 0 = never)"><input name="expiry_months" type="number" defaultValue="0" className={inputClass} /></Field>
    </SettingsForm>
  );
}
