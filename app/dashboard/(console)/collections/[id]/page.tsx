"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";

type ProductOption = { id: string; title: string };
type Collection = {
  id: string;
  title: string;
  handle: string;
  body_html: string | null;
  collection_type: string | null;
  collection_products?: Array<{ product_id: string; position?: number }> | null;
};

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading category…</p>}>
      <CategoryEditor />
    </Suspense>
  );
}

function CategoryEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void Promise.all([
      fetch(`/api/shop/collections/${id}`).then((res) => res.json()),
      fetch("/api/shop/resources?type=products").then((res) => res.json()),
    ]).then(([collectionJson, productsJson]) => {
      if (collectionJson.collection) {
        setCollection(collectionJson.collection);
        const links = collectionJson.collection.collection_products ?? [];
        setSelected(
          links
            .slice()
            .sort((a: { position?: number }, b: { position?: number }) => (a.position ?? 0) - (b.position ?? 0))
            .map((row: { product_id: string }) => row.product_id),
        );
      }
      const rows = Array.isArray(productsJson.rows) ? productsJson.rows : [];
      setProducts(rows.map((row: { id: string; title: string }) => ({ id: row.id, title: row.title })));
    });
  }, [id]);

  if (!collection) return <p className="text-sm text-muted">Loading category…</p>;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!collection) return;
    setSaving(true);
    setError("");
    setSaved("");
    const form = new FormData(event.currentTarget);
    const res = await fetch(`/api/shop/collections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: String(form.get("title") || ""),
        body_html: String(form.get("body_html") || ""),
        collection_type: collection.collection_type || "custom",
        product_ids: selected,
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save category");
      return;
    }
    setCollection((current) => (current ? { ...current, ...json.collection } : json.collection));
    setSaved("Saved");
    router.push("/dashboard");
  }

  async function remove() {
    if (!collection || collection.handle === "all") return;
    if (!window.confirm("Delete this category?")) return;
    const res = await fetch(`/api/shop/collections/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not delete");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  function toggle(productId: string) {
    setSelected((current) => (current.includes(productId) ? current.filter((item) => item !== productId) : [...current, productId]));
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl">
      <PageHeader
        title={collection.title}
        hideActionsOnMobile
        primary={
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
        secondary={
          <Button href="/dashboard/collections" variant="secondary">
            Back
          </Button>
        }
      />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      {saved ? <p className="mb-3 text-sm text-accent">{saved}</p> : null}
      <Card className="space-y-3 p-4">
        <Field label="Name">
          <input name="title" defaultValue={collection.title} className={inputClass} required />
        </Field>
        <Field label="Short description">
          <textarea name="body_html" defaultValue={collection.body_html || ""} className={areaClass} />
        </Field>
        <fieldset className="space-y-2">
          <legend className="mb-1 block text-[15px] font-medium md:text-[13px]">Products in this category</legend>
          {products.length === 0 ? (
            <p className="text-[13px] text-muted">No products yet.</p>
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
        {collection.handle !== "all" ? (
          <Button type="button" variant="secondary" onClick={() => void remove()}>
            Delete category
          </Button>
        ) : null}
      </Card>
      <MobileSave>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </MobileSave>
    </form>
  );
}
