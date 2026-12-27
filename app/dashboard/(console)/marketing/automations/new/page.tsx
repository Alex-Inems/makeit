"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Create automation" type="automations" backHref="/dashboard/marketing/automations">
      <Field label="Name"><input name="name"  className={inputClass} /></Field>
      <Field label="Trigger"><input name="trigger"  className={inputClass} /></Field>
    </CreateResource>
  );
}
