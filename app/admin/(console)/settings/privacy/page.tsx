"use client";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Customer privacy"
      build={(form, current) => ({ settings: { ...current.settings, privacy: { cookie_banner: form.get("cookie_banner")==="on" } } })}
    >
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="cookie_banner" /> Cookie banner</label>
    </SettingsForm>
  );
}
