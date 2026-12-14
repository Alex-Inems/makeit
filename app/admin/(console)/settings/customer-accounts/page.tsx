"use client";

import { Field, inputClass } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export default function Page() {
  return (
    <SettingsForm
      title="Customer accounts"
      subtitle="Shoppers sign in with Supabase email or phone before checkout."
      build={(form, current) => ({
        settings: {
          ...current.settings,
          customer_accounts: { type: String(form.get("type") || "optional") },
        },
      })}
    >
      {(current) => {
        const accounts = (current.settings.customer_accounts || {}) as { type?: string };
        const type = accounts.type === "disabled" ? "disabled" : "optional";
        return (
          <Field label="Accounts">
            <select name="type" className={inputClass} defaultValue={type}>
              <option value="optional">On — shoppers can sign in / create accounts</option>
              <option value="disabled">Off — hide account features (checkout still requires sign-in when Auth is configured)</option>
            </select>
            <p className="mt-1 text-[12px] text-muted">
              Checkout always asks shoppers to sign in first (email code, phone code, or password) via Supabase Auth. Set{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and enable Email/Phone providers in your Supabase project.
            </p>
          </Field>
        );
      }}
    </SettingsForm>
  );
}
