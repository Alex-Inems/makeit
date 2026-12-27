"use client";

import { CreateResource } from "@/components/admin/create-resource";
import { Field, inputClass } from "@/components/admin/ui";

export default function Page() {
  return (
    <CreateResource title="Create purchase order" type="purchase_orders" backHref="/dashboard/purchase-orders">
      <Field label="Name"><input name="name"  className={inputClass} /></Field>
      <Field label="Supplier"><input name="supplier"  className={inputClass} /></Field>
    </CreateResource>
  );
}
