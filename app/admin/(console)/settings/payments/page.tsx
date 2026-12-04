"use client";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";
export default function Page() {
  return (
    <SettingsForm
      title="Payments"
      subtitle="Manual payment provider (Paystack/Opay can be added as gateways)"
      build={(form, current) => ({
        settings: {
          ...current.settings,
          payments: { provider: String(form.get("provider")), test_mode: form.get("test_mode") === "on", supported: String(form.get("supported")||"").split(",") },
        },
      })}
    >
      <Field label="Provider"><input name="provider" defaultValue="manual" className={inputClass} /></Field>
      <Field label="Supported methods"><input name="supported" defaultValue="card,transfer,opay" className={inputClass} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="test_mode" defaultChecked /> Test mode</label>
    </SettingsForm>
  );
}
