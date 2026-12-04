"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, Field, PageHeader, areaClass, inputClass } from "@/components/admin/ui";
import { koboToNaira } from "@/lib/shop/money";

type Product = {
  id: string;
  title: string;
  body_html: string | null;
  vendor: string | null;
  product_type: string | null;
  status: string;
  tags: string[];
  seo_title: string | null;
  seo_description: string | null;
  product_variants: Array<{ id: string; price: number; compare_at_price: number | null; sku: string | null }>;
};

export default function ProductEditorPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading product…</p>}>
      <ProductEditor />
    </Suspense>
  );
}

function ProductEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetch(`/api/shop/products/${id}`)
      .then((res) => res.json())
      .then((json) => setProduct(json.product));
  }, [id]);

  if (!product) return <p className="text-sm text-muted">Loading product…</p>;
  const variant = product.product_variants?.[0];

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    await fetch(`/api/shop/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    setSaving(false);
    router.push("/admin/products");
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-3xl">
      <PageHeader
        title={product.title}
        primary={
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
        secondary={
          <Button
            variant="danger"
            onClick={() => {
              void fetch(`/api/shop/products/${id}`, { method: "DELETE" }).then(() => router.push("/admin/products"));
            }}
          >
            Delete
          </Button>
        }
      />
      <div className="space-y-4">
        <Card className="space-y-3 p-4">
          <Field label="Title">
            <input name="title" defaultValue={product.title} className={inputClass} />
          </Field>
          <Field label="Description">
            <textarea name="body_html" defaultValue={product.body_html ?? ""} className={areaClass} />
          </Field>
        </Card>
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          <Field label="Price (NGN)">
            <input name="price" type="number" step="0.01" defaultValue={variant ? koboToNaira(variant.price) : 0} className={inputClass} />
          </Field>
          <Field label="Compare-at price">
            <input
              name="compare_at_price"
              type="number"
              step="0.01"
              defaultValue={variant?.compare_at_price ? koboToNaira(variant.compare_at_price) : ""}
              className={inputClass}
            />
          </Field>
          <Field label="SKU">
            <input name="sku" defaultValue={variant?.sku ?? ""} className={inputClass} />
          </Field>
          <Field label="Status">
            <select name="status" defaultValue={product.status} className={inputClass}>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
          <Field label="Product type">
            <input name="product_type" defaultValue={product.product_type ?? ""} className={inputClass} />
          </Field>
          <Field label="Vendor">
            <input name="vendor" defaultValue={product.vendor ?? ""} className={inputClass} />
          </Field>
          <Field label="Tags">
            <input name="tags" defaultValue={(product.tags ?? []).join(", ")} className={inputClass} />
          </Field>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-sm font-semibold">Search engine listing</h2>
          <Field label="Page title">
            <input name="seo_title" defaultValue={product.seo_title ?? ""} className={inputClass} />
          </Field>
          <Field label="Meta description">
            <textarea name="seo_description" defaultValue={product.seo_description ?? ""} className={areaClass} />
          </Field>
        </Card>
      </div>
    </form>
  );
}
