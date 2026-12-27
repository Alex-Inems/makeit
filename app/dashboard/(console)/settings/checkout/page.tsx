"use client";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Checkout"
      build={(form, current) => ({
        settings: { ...current.settings, checkout: { guest: form.get("guest")==="on", tipping: form.get("tipping")==="on", marketing_consent: form.get("marketing_consent")==="on" } },
      })}
    >
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="guest" defaultChecked /> Allow guest checkout</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="tipping" /> Tipping</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="marketing_consent" defaultChecked /> Show email marketing consent</label>
    </SettingsForm>
  );
}
