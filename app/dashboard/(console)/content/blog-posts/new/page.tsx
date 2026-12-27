"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, areaClass, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Create blog post" type="articles" backHref="/dashboard/content/blog-posts">
      <Field label="Title"><input name="title"  className={inputClass} /></Field>
      <Field label="Handle"><input name="handle"  className={inputClass} /></Field>
      <Field label="Author"><input name="author"  className={inputClass} /></Field>
      <Field label="Body"><textarea name="body_html" className={areaClass} /></Field>
    </CreateResource>
  );
}
