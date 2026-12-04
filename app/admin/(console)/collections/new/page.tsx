"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, areaClass, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Create collection" type="collections" backHref="/admin/collections">
      <Field label="Title"><input name="title"  className={inputClass} /></Field>
      <Field label="Description"><textarea name="body_html" className={areaClass} /></Field>
      <Field label="Type"><input name="collection_type"  className={inputClass} /></Field>
    </CreateResource>
  );
}
