"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Create transfer" type="transfers" backHref="/dashboard/transfers">
      <Field label="Name"><input name="name"  className={inputClass} /></Field>
    </CreateResource>
  );
}
