"use client";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Brand"
      build={(form, current) => ({
        shop: { brand_color: String(form.get("brand_color") || "#b08956"), logo_url: String(form.get("logo_url") || "") },
        settings: { ...current.settings, brand: { slogan: String(form.get("slogan") || "") } },
      })}
    >
      <Field label="Brand color"><input name="brand_color" defaultValue="#b08956" className={inputClass} /></Field>
      <Field label="Logo URL"><input name="logo_url" className={inputClass} /></Field>
      <Field label="Slogan"><input name="slogan" className={inputClass} /></Field>
    </SettingsForm>
  );
}
