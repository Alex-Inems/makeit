"use client";

import { useState } from "react";
import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export default function Page() {
  const [creating, setCreating] = useState(false);

  return (
    <SettingsForm
      title="Custom Charge"
      subtitle="Create an additional charge for selected physical products at checkout."
      stayOnSave
      saveLabel="Create Custom Charge"
      build={(form, current) => {
        const name = String(form.get("name") || "").trim();
        const amount = String(form.get("amount") || "").trim();
        const existing = (((current.settings.checkout as { custom_charges?: Array<{ name: string; amount: string }> })?.custom_charges) ||
          []) as Array<{ name: string; amount: string }>;
        return {
          settings: {
            ...current.settings,
            checkout: {
              ...((current.settings.checkout as object) || {}),
              custom_charges: name ? [...existing, { name, amount }] : existing,
            },
          },
        };
      }}
    >
      {(current) => {
        const rows = (((current.settings.checkout as { custom_charges?: Array<{ name: string; amount: string }> })?.custom_charges) ||
          []) as Array<{ name: string; amount: string }>;
        return (
          <>
            <button type="button" className="p-btn p-btn-primary" onClick={() => setCreating(true)}>
              Create Custom Charge
            </button>
            {creating ? (
              <>
                <Field label="Name">
                  <input name="name" placeholder="Search by name" className={inputClass} />
                </Field>
                <Field label="Amount">
                  <input name="amount" placeholder="NGN" className={inputClass} />
                </Field>
              </>
            ) : null}
            {rows.length === 0 ? <p className="py-10 text-center text-[15px] text-muted">No custom charges yet. Create your first one.</p> : null}
            {rows.map((row) => (
              <p key={row.name} className="text-[14px]">
                {row.name} · {row.amount}
              </p>
            ))}
          </>
        );
      }}
    </SettingsForm>
  );
}
