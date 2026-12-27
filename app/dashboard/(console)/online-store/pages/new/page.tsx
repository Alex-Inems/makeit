"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, areaClass, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Add page" type="pages" backHref="/dashboard/online-store/pages">
      <Field label="Title"><input name="title"  className={inputClass} /></Field>
      <Field label="Handle"><input name="handle"  className={inputClass} /></Field>
      <Field label="Content"><textarea name="body_html" className={areaClass} /></Field>
    </CreateResource>
  );
}
