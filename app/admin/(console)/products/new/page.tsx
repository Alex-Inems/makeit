"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";
import type { SellMode } from "@/lib/shop/onboarding";

export default function NewProductPage() {
  const router = useRouter();
  const photoInput = useRef<HTMLInputElement>(null);
  const digitalInput = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [kind, setKind] = useState<SellMode>("store");
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [digitalFile, setDigitalFile] = useState<File | null>(null);

  useEffect(() => {
    void fetch("/api/shop/onboarding")
      .then((res) => res.json())
      .then((json) => {
        if (json.onboarding?.sell_mode === "digital") setKind("digital");
      })
      .catch(() => undefined);
  }, []);

  function pickPhotos(list: FileList | null) {
    const next = list ? [...list].filter((file) => file.type.startsWith("image/") && file.size > 0) : [];
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPhotos(next);
    setPreviews(next.map((file) => URL.createObjectURL(file)));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photos.length) {
      setError(kind === "digital" ? "Add a cover photo for the shop." : "Add at least one photo.");
      return;
    }
    if (kind === "digital" && !digitalFile) {
      setError("Upload the file buyers will download.");
      return;
    }
    setSaving(true);
    setError("");
    const form = event.currentTarget;
    const body = new FormData(form);
    body.set("status", "active");
    body.delete("images");
    for (const photo of photos) body.append("images", photo);
    if (kind === "digital") {
      body.set("is_digital", "1");
      body.set("inventory", "0");
      if (digitalFile) body.set("digital", digitalFile);
    }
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
        subtitle={kind === "digital" ? "Cover, name, price, and the download file." : "Photos, name, price — then save."}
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
          <p className="mb-1.5 text-[13px] font-medium">Product type</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`rounded-lg px-3 py-2 text-[13px] ${kind === "store" ? "bg-[#e3e3e3] font-medium" : "text-muted"}`}
              onClick={() => setKind("store")}
            >
              Physical store
            </button>
            <button
              type="button"
              className={`rounded-lg px-3 py-2 text-[13px] ${kind === "digital" ? "bg-[#e3e3e3] font-medium" : "text-muted"}`}
              onClick={() => setKind("digital")}
            >
              Digital download
            </button>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[13px] font-medium">{kind === "digital" ? "Cover photo" : "Photos"}</p>
          <button type="button" className="onboard-photo onboard-photo-compact" onClick={() => photoInput.current?.click()}>
            {previews.length ? (
              <span className="onboard-photo-grid">
                {previews.map((src) => (
                  <img key={src} src={src} alt="" />
                ))}
              </span>
            ) : (
              <span>{kind === "digital" ? "Tap for a cover photo" : "Tap to add one or more photos"}</span>
            )}
          </button>
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            multiple={kind === "store"}
            capture={kind === "store" ? "environment" : undefined}
            className="onboard-sr-file"
            onChange={(event) => pickPhotos(event.target.files)}
          />
          {photos.length > 1 ? <p className="mt-1 text-[12px] text-muted">{photos.length} photos selected</p> : null}
        </div>

        <Field label="Name">
          <input
            name="title"
            required
            className={inputClass}
            placeholder={kind === "digital" ? "Ebook: Start a side hustle" : "Red sneakers"}
            autoFocus
            enterKeyHint="next"
          />
        </Field>
        <div className="grid grid-cols-2 gap-2 md:gap-3">
          <Field label="Price (₦)">
            <input name="price" type="number" step="0.01" inputMode="decimal" required className={inputClass} placeholder="5000" enterKeyHint="next" />
          </Field>
          {kind === "store" ? (
            <Field label="In stock">
              <input name="inventory" type="number" inputMode="numeric" defaultValue="10" className={inputClass} enterKeyHint="done" />
            </Field>
          ) : (
            <Field label="Type">
              <input className={inputClass} value="Instant download" readOnly />
            </Field>
          )}
        </div>

        {kind === "digital" ? (
          <div>
            <p className="mb-1.5 text-[13px] font-medium">Downloadable file</p>
            <button type="button" className="onboard-photo onboard-photo-compact" onClick={() => digitalInput.current?.click()}>
              <span>{digitalFile ? digitalFile.name : "Upload PDF, ZIP, or similar"}</span>
            </button>
            <input
              ref={digitalInput}
              type="file"
              accept=".pdf,.zip,.doc,.docx,.xls,.xlsx,.txt,.mp3,.mp4,application/pdf,application/zip"
              className="onboard-sr-file"
              onChange={(event) => setDigitalFile(event.target.files?.[0] || null)}
            />
          </div>
        ) : null}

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
