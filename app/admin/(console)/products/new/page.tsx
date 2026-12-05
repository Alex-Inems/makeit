"use client";

import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Card, Field, PageHeader, areaClass, inputClass } from "@/components/admin/ui";

export default function NewProductPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <NewProductForm />
    </Suspense>
  );
}

function NewProductForm() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/shop/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save");
      return;
    }
    router.push(`/admin/products/${json.product.id}`);
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-3xl">
      <PageHeader
        title="Add product"
        primary={
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
      />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <div className="space-y-4">
        <Card className="space-y-3 p-4">
          <Field label="Title">
            <input name="title" required className={inputClass} placeholder="Short sleeve t-shirt" />
          </Field>
          <Field label="Description">
            <textarea name="body_html" className={areaClass} placeholder="Product description" />
          </Field>
        </Card>
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          <Field label="Price (NGN)">
            <input name="price" type="number" step="0.01" defaultValue="0" className={inputClass} />
          </Field>
          <Field label="Compare-at price">
            <input name="compare_at_price" type="number" step="0.01" className={inputClass} />
          </Field>
          <Field label="SKU">
            <input name="sku" className={inputClass} />
          </Field>
          <Field label="Quantity">
            <input name="inventory" type="number" defaultValue="0" className={inputClass} />
          </Field>
        </Card>
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          <Field label="Status">
            <select name="status" className={inputClass} defaultValue="active">
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
          <Field label="Product type">
            <input name="product_type" className={inputClass} />
          </Field>
          <Field label="Vendor">
            <input name="vendor" className={inputClass} defaultValue="MAKEIT" />
          </Field>
          <Field label="Tags">
            <input name="tags" className={inputClass} placeholder="comma,separated" />
          </Field>
        </Card>
      </div>
    </form>
  );
}
