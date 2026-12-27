"use client";

import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Card, Field, PageHeader, inputClass } from "@/components/admin/ui";

export default function NewCustomerPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <NewCustomerForm />
    </Suspense>
  );
}

function NewCustomerForm() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/shop/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...Object.fromEntries(form.entries()),
        accepts_marketing: form.get("accepts_marketing") === "on",
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (json.customer) router.push(`/dashboard/customers/${json.customer.id}`);
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl">
      <PageHeader title="Add customer" primary={<Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>} />
      <Card className="grid gap-3 p-4 sm:grid-cols-2">
        <Field label="First name">
          <input name="first_name" className={inputClass} />
        </Field>
        <Field label="Last name">
          <input name="last_name" className={inputClass} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" required className={`${inputClass} sm:col-span-2`} />
        </Field>
        <Field label="Phone">
          <input name="phone" className={inputClass} />
        </Field>
        <Field label="Address">
          <input name="address1" className={inputClass} />
        </Field>
        <Field label="City">
          <input name="city" className={inputClass} defaultValue="Lagos" />
        </Field>
        <Field label="Tags">
          <input name="tags" className={inputClass} />
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="accepts_marketing" />
          Customer accepts email marketing
        </label>
      </Card>
    </form>
  );
}
