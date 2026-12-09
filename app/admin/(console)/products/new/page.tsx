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
      setError(json.error || "Could not save");
      return;
    }
    router.push("/admin/products?added=1");
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl">
      <PageHeader
        title="Add product"
        subtitle="Name, photo, and price. One save puts it in your shop."
        hideActionsOnMobile
        primary={
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
      />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <Card className="space-y-3 p-4">
        <Field label="Name">
          <input name="title" required className={inputClass} placeholder="Red sneakers" autoFocus />
        </Field>
        <div>
          <p className="mb-2 text-[15px] font-medium md:text-[13px]">Photo</p>
          <button type="button" className="onboard-photo" onClick={() => input.current?.click()}>
            {preview ? <img src={preview} alt="" /> : <span>Tap to add a photo</span>}
          </button>
          <input ref={input} type="file" accept="image/*" className="onboard-sr-file" onChange={(event) => pick(event.target.files?.[0] || null)} />
        </div>
        <Field label="Price (naira)">
          <input name="price" type="number" step="0.01" inputMode="decimal" required className={inputClass} placeholder="5000" />
        </Field>
        <Field label="How many in stock">
          <input name="inventory" type="number" inputMode="numeric" defaultValue="10" className={inputClass} />
        </Field>
        <Field label="Short description (optional)">
          <textarea name="body_html" className={areaClass} placeholder="What is it?" />
        </Field>
      </Card>
      <MobileSave>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </MobileSave>
    </form>
  );
}
