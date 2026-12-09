"use client";

import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { MediaPicker, uploadPendingMedia, type PendingMedia } from "@/components/admin/media-picker";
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
  const [pending, setPending] = useState<PendingMedia[]>([]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    if (!pending.length) {
      setSaving(false);
      setError("Add a photo. Products need a picture to go in the shop.");
      return;
    }
    const payload = Object.fromEntries(form.entries());
    const res = await fetch("/api/shop/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, status: "draft" }),
    });
    const json = await res.json();
    if (!res.ok) {
      setSaving(false);
      setError(json.error || "Could not save");
      return;
    }
    try {
      await uploadPendingMedia(json.product.id, pending);
    } catch {
      setSaving(false);
      setError("The photo did not upload. Try another picture.");
      return;
    }
    if (String(payload.status || "active") === "active") {
      const live = await fetch(`/api/shop/products/${json.product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "active" }),
      });
      if (!live.ok) {
        setSaving(false);
        setError("Add a photo before this product can go live.");
        return;
      }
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
        <Card className="p-4">
          <MediaPicker media={[]} pending={pending} onPending={setPending} />
        </Card>
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          <Field label="Price (NGN)">
            <input name="price" type="number" step="0.01" inputMode="decimal" defaultValue="0" className={inputClass} />
          </Field>
          <Field label="Compare-at price">
            <input name="compare_at_price" type="number" step="0.01" inputMode="decimal" className={inputClass} />
          </Field>
          <Field label="SKU">
            <input name="sku" className={inputClass} />
          </Field>
          <Field label="Quantity">
            <input name="inventory" type="number" inputMode="numeric" defaultValue="0" className={inputClass} />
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
