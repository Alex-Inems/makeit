"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MediaPicker, type ProductImage } from "@/components/admin/media-picker";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";
import { formatMoney, formatNairaInput, koboToNaira, nairaToKobo, parseNaira } from "@/lib/shop/money";
import { unitProfit } from "@/lib/shop/profit";
import { OutlineEditor } from "@/components/admin/outline-editor";
import { offerKind } from "@/lib/storefront/product-type";
import { productOutline, withOutline } from "@/lib/storefront/outline";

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
  is_digital?: boolean | null;
  digital_filename?: string | null;
  digital_content_type?: string | null;
  digital_size_bytes?: number | null;
  digital_storage_path?: string | null;
  product_media?: Array<ProductImage & { position?: number }> | null;
  product_variants: Array<{
    id: string;
    price: number;
    cost: number | null;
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
  const [digitalBusy, setDigitalBusy] = useState(false);
  const [supplierPrice, setSupplierPrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [outline, setOutline] = useState<string[]>([]);

  useEffect(() => {
    void fetch(`/api/shop/products/${id}`)
      .then((res) => res.json())
      .then((json) => {
        setProduct(json.product);
        setOutline(productOutline(json.product));
        const first = json.product?.product_variants?.[0];
        setSellingPrice(formatNairaInput(first ? koboToNaira(first.price) : 0));
        setSupplierPrice(formatNairaInput(first?.cost ? koboToNaira(first.cost) : 0));
      });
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
    const price = parseNaira(form.get("price"));
    if (!Number.isFinite(price) || price < 0) {
      setSaving(false);
      setError("Enter a price like 30,000");
      return;
    }
    const physical = current.product_type === "Physical Product" || (!current.is_digital && !current.product_type);
    const supplier = physical ? parseNaira(form.get("supplier_price")) : null;
    if (physical && (!Number.isFinite(supplier) || (supplier ?? 0) < 0)) {
      setSaving(false);
      setError("Enter a supplier price like 18,000");
      return;
    }
    const nextStatus = String(form.get("status") || current.status);
    if (nextStatus === "active" && !(current.product_media ?? []).some((item) => item.src)) {
      setSaving(false);
      setError("Add a photo before this product can go live.");
      return;
    }
    const res = await fetch(`/api/shop/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...Object.fromEntries(form.entries()),
        price,
        supplier_price: physical ? supplier : undefined,
        tags: withOutline(current.tags || [], outline),
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save");
      return;
    }
    setProduct(json.product);
    const first = json.product?.product_variants?.[0];
    setSellingPrice(formatNairaInput(first ? koboToNaira(first.price) : 0));
    setSupplierPrice(formatNairaInput(first?.cost ? koboToNaira(first.cost) : 0));
    setSaved("Saved");
    router.push("/dashboard");
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-3xl product-form-mobile">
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
              void fetch(`/api/shop/products/${id}`, { method: "DELETE" }).then(() => router.push("/dashboard/products"));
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
          {["course", "register", "download", "stream"].includes(offerKind(current)) ? (
            <OutlineEditor
              label={offerKind(current) === "register" ? "Timeline" : offerKind(current) === "course" ? "Syllabus" : "What's included"}
              help="Each line belongs to this item only. It shows on the Campus page for this course, event, or download."
              lines={outline.length ? outline : [""]}
              onChange={setOutline}
            />
          ) : null}
        </Card>
        <Card className="p-4">
          <MediaPicker
            productId={product.id}
            media={media}
            onMedia={(next) => setProduct((current) => (current ? { ...current, product_media: next } : current))}
          />
        </Card>
        <Card className="space-y-3 p-3 md:p-4">
          <details className="group" open={Boolean(current.is_digital) || undefined}>
            <summary className="cursor-pointer list-none text-[14px] font-semibold md:text-[15px] [&::-webkit-details-marker]:hidden">
              Digital download
              <span className="mt-0.5 block text-[12px] font-normal text-muted">Optional — PDF/ZIP after payment</span>
            </summary>
            <div className="mt-3 space-y-3">
              <label className="flex min-h-11 items-start gap-3 text-[14px] md:text-[15px]">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={Boolean(current.is_digital)}
                  disabled={digitalBusy}
                  onChange={(event) => {
                    const next = event.target.checked;
                    setDigitalBusy(true);
                    void fetch(`/api/shop/products/${id}/digital`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ is_digital: next }),
                    })
                      .then(async (res) => {
                        const json = await res.json();
                        if (!res.ok) throw new Error(json.error || "Could not update");
                        setProduct(json.product);
                      })
                      .catch((err: Error) => setError(err.message))
                      .finally(() => setDigitalBusy(false));
                  }}
                />
                <span>
                  <span className="font-medium">This is a digital product</span>
                  <span className="block text-[12px] text-muted">No shipping. File unlocks after payment.</span>
                </span>
              </label>
              {current.is_digital ? (
                <div className="space-y-2 rounded-xl border border-line p-3">
                  {current.digital_filename ? (
                    <p className="text-[13px]">
                      Current file: <span className="font-medium">{current.digital_filename}</span>
                      {current.digital_size_bytes
                        ? ` · ${Math.max(1, Math.round(current.digital_size_bytes / 1024))} KB`
                        : ""}
                    </p>
                  ) : (
                    <p className="text-[13px] text-muted">No file uploaded yet — required before going live.</p>
                  )}
                  <Field label="Upload file (max 40MB)">
                    <input
                      type="file"
                      className={inputClass}
                      accept=".pdf,.zip,.doc,.docx,.xls,.xlsx,.txt,.mp3,.m4a,.mp4,application/pdf,application/zip"
                      disabled={digitalBusy}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;
                        const body = new FormData();
                        body.set("file", file);
                        setDigitalBusy(true);
                        setError("");
                        void fetch(`/api/shop/products/${id}/digital`, { method: "POST", body })
                          .then(async (res) => {
                            const json = await res.json();
                            if (!res.ok) throw new Error(json.error || "Upload failed");
                            setProduct(json.product);
                            setSaved("Digital file saved");
                          })
                          .catch((err: Error) => setError(err.message))
                          .finally(() => {
                            setDigitalBusy(false);
                            event.target.value = "";
                          });
                      }}
                    />
                  </Field>
                  {current.digital_filename ? (
                    <Button
                      variant="secondary"
                      disabled={digitalBusy}
                      onClick={() => {
                        if (!window.confirm("Remove the digital file from this product?")) return;
                        setDigitalBusy(true);
                        void fetch(`/api/shop/products/${id}/digital`, { method: "DELETE" })
                          .then(async (res) => {
                            const json = await res.json();
                            if (!res.ok) throw new Error(json.error || "Could not remove file");
                            setProduct(json.product);
                          })
                          .catch((err: Error) => setError(err.message))
                          .finally(() => setDigitalBusy(false));
                      }}
                    >
                      Remove file
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </details>
        </Card>
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          {current.product_type === "Physical Product" || (!current.is_digital && !current.product_type) ? (
            <Field label="Supplier price (naira)">
              <input
                name="supplier_price"
                type="text"
                inputMode="decimal"
                value={supplierPrice}
                onChange={(event) => setSupplierPrice(event.target.value)}
                className={inputClass}
                onBlur={(event) => {
                  if (event.target.value.trim()) setSupplierPrice(formatNairaInput(event.target.value));
                }}
              />
            </Field>
          ) : null}
          <Field label={current.product_type === "Physical Product" || (!current.is_digital && !current.product_type) ? "Selling price (naira)" : "Price (naira)"}>
            <input
              name="price"
              type="text"
              inputMode="decimal"
              value={sellingPrice}
              onChange={(event) => setSellingPrice(event.target.value)}
              className={inputClass}
              onBlur={(event) => {
                if (event.target.value.trim()) setSellingPrice(formatNairaInput(event.target.value));
              }}
            />
          </Field>
          {current.product_type === "Physical Product" || (!current.is_digital && !current.product_type) ? (
            <div className="sm:col-span-2 rounded-xl border border-line bg-[#f8fafc] px-3 py-3 text-[14px]">
              <p className="font-medium">What the customer pays</p>
              <p className="mt-1 text-[12px] leading-5 text-muted">
                Customers see your selling price plus Yangaa’s 4% fee. Bachs adds its own payment fee on the payment page. You receive the selling price you enter.
              </p>
              {(() => {
                const money = unitProfit(
                  nairaToKobo(Number.isFinite(parseNaira(sellingPrice)) ? parseNaira(sellingPrice) : 0),
                  nairaToKobo(Number.isFinite(parseNaira(supplierPrice)) ? parseNaira(supplierPrice) : 0),
                );
                return (
                  <div className="mt-2 space-y-1">
                    <p className="flex justify-between"><span className="text-muted">You receive</span><span>{formatMoney(money.selling)}</span></p>
                    <p className="flex justify-between"><span className="text-muted">Yangaa fee (4%)</span><span>{formatMoney(money.fee)}</span></p>
                    <p className="flex justify-between font-semibold"><span>Customer sees</span><span>{formatMoney(money.customer)}</span></p>
                    <p className="flex justify-between"><span className="text-muted">Supplier cost</span><span>{formatMoney(money.cost)}</span></p>
                    <p className="flex justify-between font-semibold"><span>Your profit</span><span>{formatMoney(money.profit)}</span></p>
                  </div>
                );
              })()}
            </div>
          ) : null}
          {current.is_digital ? (
            <p className="sm:col-span-2 text-[12px] leading-5 text-muted">
              Customers see this price plus Yangaa’s 4% fee. Bachs adds its payment fee on the payment page. You receive the amount you enter.
            </p>
          ) : null}
          {!current.is_digital ? (
            <Field label="How many in stock">
              <input name="inventory" type="number" inputMode="numeric" defaultValue={variantStock(product)} className={inputClass} />
            </Field>
          ) : null}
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
            void fetch(`/api/shop/products/${id}`, { method: "DELETE" }).then(() => router.push("/dashboard/products"));
          }}
        >
          Delete
        </button>
      </div>
    </form>
  );
}
