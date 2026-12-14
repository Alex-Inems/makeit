"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MediaPicker, type ProductImage } from "@/components/admin/media-picker";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";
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
  product_media?: Array<ProductImage & { position?: number }> | null;
  product_variants: Array<{
    id: string;
    price: number;
    compare_at_price: number | null;
    sku: string | null;
    inventory_items?: Array<{ inventory_levels?: Array<{ available: number | null }> }> | { inventory_levels?: Array<{ available: number | null }> };
  }>;
};

function asList<T>(value: T | T[] | null | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function variantStock(product: Product) {
  const variant = product.product_variants?.[0];
  const levels = asList(variant?.inventory_items).flatMap((item) => item.inventory_levels ?? []);
  if (!levels.length) return 0;
  return levels.reduce((sum, level) => sum + Number(level.available ?? 0), 0);
}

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
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch(`/api/shop/products/${id}`)
      .then((res) => res.json())
      .then((json) => setProduct(json.product));
  }, [id]);

  if (!product) return <p className="text-sm text-muted">Loading product…</p>;
  const current = product;
  const variant = current.product_variants?.[0];
  const media = (current.product_media ?? []).slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved("");
    const form = new FormData(event.currentTarget);
    const nextStatus = String(form.get("status") || current.status);
    if (nextStatus === "active" && !(current.product_media ?? []).some((item) => item.src)) {
      setSaving(false);
      setError("Add a photo before this product can go live.");
      return;
    }
    const res = await fetch(`/api/shop/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save");
      return;
    }
    setProduct(json.product);
    setSaved("Saved");
    router.push("/admin/products");
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-3xl">
      <PageHeader
        title={product.title}
        hideActionsOnMobile
        primary={
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
        secondary={
          <Button
            variant="danger"
            onClick={() => {
              if (!window.confirm("Delete this product?")) return;
              void fetch(`/api/shop/products/${id}`, { method: "DELETE" }).then(() => router.push("/admin/products"));
            }}
          >
            Delete
          </Button>
        }
      />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      {saved ? <p className="mb-3 text-sm text-accent">{saved}</p> : null}
      <div className="space-y-4">
        <Card className="space-y-3 p-4">
          <Field label="Name">
            <input name="title" defaultValue={product.title} className={inputClass} />
          </Field>
          <Field label="Description">
            <textarea name="body_html" defaultValue={product.body_html ?? ""} className={areaClass} />
          </Field>
        </Card>
        <Card className="p-4">
          <MediaPicker
            productId={product.id}
            media={media}
            onMedia={(next) => setProduct((current) => (current ? { ...current, product_media: next } : current))}
          />
        </Card>
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          <Field label="Price (naira)">
            <input name="price" type="number" step="0.01" inputMode="decimal" defaultValue={variant ? koboToNaira(variant.price) : 0} className={inputClass} />
          </Field>
          <Field label="How many in stock">
            <input name="inventory" type="number" inputMode="numeric" defaultValue={variantStock(product)} className={inputClass} />
          </Field>
          <Field label="Show in shop">
            <select name="status" defaultValue={product.status === "archived" ? "draft" : product.status} className={inputClass}>
              <option value="active">Yes, people can buy it</option>
              <option value="draft">No, keep it hidden</option>
            </select>
          </Field>
        </Card>
        <MobileSave>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </MobileSave>
        <button
          type="button"
          className="mt-2 min-h-11 w-full text-[15px] text-danger md:hidden"
          onClick={() => {
            if (!window.confirm("Delete this product?")) return;
            void fetch(`/api/shop/products/${id}`, { method: "DELETE" }).then(() => router.push("/admin/products"));
          }}
        >
          Delete
        </button>
      </div>
    </form>
  );
}
