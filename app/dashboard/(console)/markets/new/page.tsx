"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Add market" type="markets" backHref="/dashboard/markets">
      <Field label="Name"><input name="name"  className={inputClass} /></Field>
      <Field label="Handle"><input name="handle"  className={inputClass} /></Field>
      <Field label="Currency"><input name="currency"  className={inputClass} /></Field>
    </CreateResource>
  );
}
