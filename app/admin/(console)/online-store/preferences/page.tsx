"use client";

import { Field } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export default function PreferencesPage() {
  return (
    <SettingsForm
      title="Store preferences"
      subtitle="Password page and brand color"
      build={(form) => ({
        shop: {
          password_enabled: form.get("password_enabled") === "on",
          brand_color: String(form.get("brand_color") || "#b08956"),
        },
      })}
    >
      <PrefsFields />
    </SettingsForm>
  );
}

function PrefsFields() {
  return (
    <>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="password_enabled" />
        Enable password page
      </label>
      <Field label="Brand color">
        <input name="brand_color" type="color" defaultValue="#b08956" className="h-9 w-16" />
      </Field>
    </>
  );
}
