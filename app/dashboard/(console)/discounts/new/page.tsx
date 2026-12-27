"use client";

import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/admin/ui";

export default function NewDiscountPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <NewDiscountForm />
    </Suspense>
  );
}

function NewDiscountForm() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    await fetch("/api/shop/discounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    router.push("/dashboard/discounts");
  }
  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl">
      <PageHeader title="Create discount" primary={<Button type="submit" disabled={saving}>Save</Button>} />
      <Card className="space-y-3 p-4">
        <Field label="Title"><input name="title" required className={inputClass} /></Field>
        <Field label="Code"><input name="code" required className={inputClass} /></Field>
        <Field label="Type">
          <select name="value_type" className={inputClass}>
            <option value="percentage">Percentage</option>
            <option value="fixed_amount">Fixed amount</option>
            <option value="free_shipping">Free shipping</option>
          </select>
        </Field>
        <Field label="Value"><input name="value" type="number" defaultValue="10" className={inputClass} /></Field>
      </Card>
    </form>
  );
}
