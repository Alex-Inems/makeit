"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Create order" type="draft_orders" backHref="/dashboard/orders/drafts" transform={({ email, note }) => ({ name: "D" + Date.now().toString().slice(-6), email, note, status: "open" })}>
      <Field label="Customer email"><input name="email"  className={inputClass} /></Field>
      <Field label="Note"><input name="note"  className={inputClass} /></Field>
    </CreateResource>
  );
}
