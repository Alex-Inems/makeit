"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Issue gift card" type="gift_cards" backHref="/dashboard/gift-cards" transform={({ initial_value, note }) => ({ initial_value: Math.round(Number(initial_value || 0) * 100), balance: Math.round(Number(initial_value || 0) * 100), note, code_last_characters: Math.random().toString(36).slice(-4).toUpperCase(), status: "active" })}>
      <Field label="Initial value (NGN)"><input name="initial_value" type="number" className={inputClass} /></Field>
      <Field label="Note"><input name="note"  className={inputClass} /></Field>
    </CreateResource>
  );
}
