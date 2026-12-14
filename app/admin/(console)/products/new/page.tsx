"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";

export default function NewProductPage() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  function pick(next: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : "");
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Add a photo. Products need a picture to go in the shop.");
      return;
    }
    setSaving(true);
    setError("");
    const form = event.currentTarget;
    const body = new FormData(form);
    body.set("status", "active");
    body.set("images", file);
    const res = await fetch("/api/shop/products", { method: "POST", body });
    const json = await res.json();
    if (!res.ok) {
      setSaving(false);
      if (json.email_verification_required) {
        setError("Verify your email first — then your products will show in the shop.");
        window.setTimeout(() => router.push("/admin/verify-email?from=/admin/products/new"), 1200);
        return;
      }
      setError(json.error || "Could not save");
      return;
    }
    // Draft means it was saved but not published (e.g. missing photo path).
    if (json.product?.status && json.product.status !== "active") {
      setSaving(false);
      setError("Saved as hidden. Open the product and set “Show in shop” to Yes after verifying email.");
      router.push(`/admin/products/${json.product.id}`);
      return;
    }
    router.push("/admin/products?added=1");
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl product-form-mobile">
      <PageHeader
        title="Add product"
        subtitle="Photo, name, price — then save."
        hideActionsOnMobile
        primary={
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
      />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <Card className="space-y-3 p-3 md:space-y-4 md:p-4">
        <div>
          <p className="mb-1.5 text-[13px] font-medium md:text-[13px] md:mb-2">Photo</p>
          <button type="button" className="onboard-photo onboard-photo-compact" onClick={() => input.current?.click()}>
            {preview ? <img src={preview} alt="" /> : <span>Tap to take or choose a photo</span>}
          </button>
          <input
            ref={input}
            type="file"
            accept="image/*"
            capture="environment"
            className="onboard-sr-file"
            onChange={(event) => pick(event.target.files?.[0] || null)}
          />
        </div>
        <Field label="Name">
          <input name="title" required className={inputClass} placeholder="Red sneakers" autoFocus enterKeyHint="next" />
        </Field>
        <div className="grid grid-cols-2 gap-2 md:gap-3">
          <Field label="Price (₦)">
            <input name="price" type="number" step="0.01" inputMode="decimal" required className={inputClass} placeholder="5000" enterKeyHint="next" />
          </Field>
          <Field label="In stock">
            <input name="inventory" type="number" inputMode="numeric" defaultValue="10" className={inputClass} enterKeyHint="done" />
          </Field>
        </div>
        <Field label="Description (optional)">
          <textarea name="body_html" className={`${areaClass} min-h-[4.5rem] md:min-h-28`} placeholder="What is it?" rows={2} />
        </Field>
      </Card>
      <MobileSave>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save product"}
        </Button>
      </MobileSave>
    </form>
  );
}
