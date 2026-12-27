"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Add location" type="locations" backHref="/dashboard/settings/locations">
      <Field label="Name"><input name="name" required className={inputClass} /></Field>
      <Field label="Address"><input name="address1" className={inputClass} /></Field>
      <Field label="City"><input name="city" className={inputClass} /></Field>
      <Field label="Country"><input name="country_code" defaultValue="NG" className={inputClass} /></Field>
    </CreateResource>
  );
}
