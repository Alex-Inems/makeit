"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";

type ProductOption = { id: string; title: string };

export default function Page() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/shop/resources?type=products")
      .then((res) => res.json())
      .then((json) => {
        const rows = Array.isArray(json.rows) ? json.rows : [];
        setProducts(rows.map((row: { id: string; title: string }) => ({ id: row.id, title: row.title })));
      })
      .catch(() => undefined);
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    if (!title) {
      setSaving(false);
      setError("Add a category name");
      return;
    }
    const res = await fetch("/api/shop/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        body_html: String(form.get("body_html") || ""),
        collection_type: "custom",
        product_ids: selected,
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save category");
      return;
    }
    router.push(`/admin/collections/${json.collection.id}`);
    router.refresh();
  }

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl">
      <PageHeader
        title="Add category"
        hideActionsOnMobile
        primary={
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
        secondary={
          <Button href="/admin/collections" variant="secondary">
            Back
          </Button>
        }
      />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <Card className="space-y-3 p-4">
        <Field label="Name">
          <input name="title" className={inputClass} placeholder="Hoodies, Outdoor, New…" required />
        </Field>
        <Field label="Short description">
          <textarea name="body_html" className={areaClass} placeholder="Optional" />
        </Field>
        <fieldset className="space-y-2">
          <legend className="mb-1 block text-[15px] font-medium md:text-[13px]">Products in this category</legend>
          {products.length === 0 ? (
            <p className="text-[13px] text-muted">No products yet. Add products first, then assign them here.</p>
          ) : (
            <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-line p-2">
              {products.map((product) => (
                <label key={product.id} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-[15px] hover:bg-sidebar">
                  <input type="checkbox" checked={selected.includes(product.id)} onChange={() => toggle(product.id)} />
                  <span className="truncate">{product.title}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>
      </Card>
      <MobileSave>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </MobileSave>
    </form>
  );
}
