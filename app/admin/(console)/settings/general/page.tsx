"use client";

import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm, shopValue } from "@/components/admin/settings-form";

const keys = ["name","email","customer_email","phone","address1","city","zip","country_code","currency","timezone","unit_system"] as const;
const labels: Record<string, string> = {
  name: "Store name",
  email: "Store email",
  customer_email: "Customer email",
  phone: "Phone",
  address1: "Address",
  city: "City",
  zip: "Postal code",
  country_code: "Country",
  currency: "Store currency",
  timezone: "Timezone",
  unit_system: "Unit system",
};

export default function GeneralSettings() {
  return (
    <SettingsForm
      title="General"
      subtitle="Store details"
      build={(form) => ({
        shop: Object.fromEntries(
          keys.map((key) => [key, String(form.get(key) || "")]).filter(([, value]) => value !== ""),
        ),
      })}
    >
      {(current) => (
        <>
          {keys.map((key) => (
            <Field key={key} label={labels[key]}>
              <input name={key} defaultValue={shopValue(current.shop, key)} className={inputClass} />
            </Field>
          ))}
        </>
      )}
    </SettingsForm>
  );
}

