"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Create campaign" type="marketing_campaigns" backHref="/dashboard/marketing">
      <Field label="Name"><input name="name"  className={inputClass} /></Field>
      <Field label="Channel"><input name="channel"  className={inputClass} /></Field>
    </CreateResource>
  );
}
