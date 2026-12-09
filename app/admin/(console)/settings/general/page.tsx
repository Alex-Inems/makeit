"use client";

import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";

export default function GeneralSettings() {
  return (
    <SettingsForm
      title="Shop"
      subtitle="What people see on receipts and WhatsApp."
      build={(form) => ({
        shop: {
          name: String(form.get("name") || ""),
          phone: String(form.get("phone") || ""),
          email: String(form.get("email") || ""),
          city: String(form.get("city") || ""),
        },
      })}
    >
      {(current) => (
        <>
          <Field label="Shop name">
            <input name="name" defaultValue={shopValue(current.shop, "name")} className={inputClass} />
          </Field>
          <Field label="WhatsApp number">
            <input name="phone" defaultValue={shopValue(current.shop, "phone")} className={inputClass} placeholder="0803 000 0000" />
          </Field>
          <Field label="Email">
            <input name="email" type="email" defaultValue={shopValue(current.shop, "email")} className={inputClass} />
          </Field>
          <Field label="City">
            <input name="city" defaultValue={shopValue(current.shop, "city")} className={inputClass} placeholder="Lagos" />
          </Field>
        </>
      )}
    </SettingsForm>
  );
}
