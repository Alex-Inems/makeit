"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, MobileSave, PageHeader, areaClass, inputClass } from "@/components/admin/ui";
import type { SellMode } from "@/lib/shop/onboarding";

/** Soften large camera photos so the page stays responsive. */
function compactImageFile(file: File, maxEdge = 1600, quality = 0.72): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 400_000) return Promise.resolve(file);
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name.replace(/\.\w+$/, ".jpg") || "photo.jpg", { type: "image/jpeg" }));
        },
        "image/jpeg",
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

async function uploadMediaInBackground(productId: string, photos: File[], digitalFile: File | null, wantActive: boolean) {
  try {
    for (const photo of photos) {
      const body = new FormData();
      body.set("file", photo);
      await fetch(`/api/shop/products/${productId}/media`, { method: "POST", body });
    }
    if (digitalFile) {
      const body = new FormData();
      body.set("file", digitalFile);
      await fetch(`/api/shop/products/${productId}/digital`, { method: "POST", body });
    }
    if (wantActive) {
      await fetch(`/api/shop/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "active" }),
      });
    }
  } catch (error) {
    console.error("[products] background media", error);
  }
}

export default function NewProductPage() {
  const router = useRouter();
  const photoInput = useRef<HTMLInputElement>(null);
  const digitalInput = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [kind, setKind] = useState<SellMode | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [digitalFile, setDigitalFile] = useState<File | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    void fetch("/api/shop/onboarding")
      .then((res) => res.json())
      .then((json) => {
        const mode = json.onboarding?.sell_mode === "digital" ? "digital" : "store";
        const fromBrand = json.brand?.sell_mode === "digital" ? "digital" : json.brand?.sell_mode === "store" ? "store" : null;
        setKind(fromBrand || mode);
      })
      .catch(() => setKind("store"));
  }, []);

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  async function pickPhotos(list: FileList | null) {
    const raw = list ? [...list].filter((file) => file.type.startsWith("image/") && file.size > 0) : [];
    const next = await Promise.all(raw.slice(0, kind === "digital" ? 1 : 8).map((file) => compactImageFile(file)));
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPhotos(next);
    setPreviews(next.map((file) => URL.createObjectURL(file)));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!kind) return;
    if (!photos.length) {
      setError(kind === "digital" ? "Add a cover photo for the shop." : "Add at least one photo.");
      return;
    }
    if (kind === "digital" && !digitalFile) {
      setError("Upload the file buyers will download.");
      return;
    }

    const form = event.currentTarget;
    const title = String(new FormData(form).get("title") || "").trim();
    const price = Number(new FormData(form).get("price") || 0);
    const inventory = Number(new FormData(form).get("inventory") || 10);
    const bodyHtml = String(new FormData(form).get("body_html") || "");

    setSaving(true);
    setError("");

    // Fast path: JSON create only — no file upload on the critical path.
    const res = await fetch("/api/shop/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        price,
        inventory: kind === "digital" ? 0 : inventory,
        body_html: bodyHtml || undefined,
        status: "draft",
        is_digital: kind === "digital" ? "1" : undefined,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.product?.id) {
      setSaving(false);
      if (json.email_verification_required) {
        setError("Verify your email first — then your products will show in the shop.");
        window.setTimeout(() => router.push("/admin/verify-email?from=/admin/products/new"), 1200);
        return;
      }
      setError(json.error || "Could not save");
      return;
    }

    const productId = String(json.product.id);
    const photosToSend = photos;
    const digitalToSend = digitalFile;

    // Media continues after navigation (SPA fetch is not cancelled).
    void uploadMediaInBackground(productId, photosToSend, digitalToSend, true);

    setSaving(false);
    startTransition(() => {
      router.push("/admin");
    });
  }

  if (!kind) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  const digital = kind === "digital";

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="mx-auto max-w-xl product-form-mobile">
      <PageHeader
        title={digital ? "Add download" : "Add product"}
        subtitle={digital ? "Cover, name, price, and the download file." : "Photos, name, price — then save."}
        hideActionsOnMobile
        primary={
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
      />
      {error ? <p className="mb-3 text-sm text-danger">{error}</p> : null}
      <Card className="space-y-3 p-3 md:space-y-4 md:p-4">
        <p className="m-0 text-[13px] text-muted">{digital ? "Digital store — downloads only." : "Physical store — shippable products."}</p>

        <div>
          <p className="mb-1.5 text-[13px] font-medium">{digital ? "Cover photo" : "Photos"}</p>
          <button type="button" className="onboard-photo onboard-photo-compact" onClick={() => photoInput.current?.click()}>
            {previews.length ? (
              <span className="onboard-photo-grid">
                {previews.map((src) => (
                  <img key={src} src={src} alt="" decoding="async" />
                ))}
              </span>
            ) : (
              <span>{digital ? "Tap for a cover photo" : "Tap to add one or more photos"}</span>
            )}
          </button>
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            multiple={!digital}
            className="onboard-sr-file"
            onChange={(event) => void pickPhotos(event.target.files)}
          />
          {photos.length > 1 ? <p className="mt-1 text-[12px] text-muted">{photos.length} photos selected</p> : null}
        </div>

        <Field label="Name">
          <input
            name="title"
            required
            className={inputClass}
            placeholder={digital ? "Ebook: Start a side hustle" : "Red sneakers"}
            enterKeyHint="next"
            autoComplete="off"
          />
        </Field>
        <div className="grid grid-cols-2 gap-2 md:gap-3">
          <Field label="Price (₦)">
            <input name="price" type="number" step="0.01" inputMode="decimal" required className={inputClass} placeholder="5000" enterKeyHint="next" />
          </Field>
          {!digital ? (
            <Field label="In stock">
              <input name="inventory" type="number" inputMode="numeric" defaultValue="10" className={inputClass} enterKeyHint="done" />
            </Field>
          ) : (
            <Field label="Type">
              <input className={inputClass} value="Instant download" readOnly tabIndex={-1} />
            </Field>
          )}
        </div>

        {digital ? (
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
