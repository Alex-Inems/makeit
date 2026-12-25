"use client";

import { useRef, useState } from "react";
import { readJson } from "@/lib/http/json";
import { compactImageFile } from "@/lib/media/compact-image";
import type { SellMode } from "@/lib/shop/onboarding";

async function uploadAndPublish(productId: string, photos: File[], digitalFile: File | null) {
  for (const photo of photos) {
    const body = new FormData();
    body.set("file", photo);
    const media = await fetch(`/api/shop/products/${productId}/media`, { method: "POST", body, credentials: "same-origin" });
    if (!media.ok) {
      const json = await readJson<{ error?: string }>(media, { error: "Could not upload the product photo" });
      throw new Error(json.error || "Could not upload the product photo");
    }
  }
  if (digitalFile) {
    const body = new FormData();
    body.set("file", digitalFile);
    const digital = await fetch(`/api/shop/products/${productId}/digital`, { method: "POST", body, credentials: "same-origin" });
    if (!digital.ok) {
      const json = await readJson<{ error?: string }>(digital, { error: "Could not upload the download file" });
      throw new Error(json.error || "Could not upload the download file");
    }
  }
  const published = await fetch(`/api/shop/products/${productId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ status: "active" }),
  });
  if (!published.ok) {
    const json = await readJson<{ error?: string }>(published, { error: "Could not put this item in the shop" });
    throw new Error(json.error || "Could not put this item in the shop");
  }
}

async function createProduct(payload: Record<string, unknown>) {
  return fetch("/api/shop/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify(payload),
  });
}

export function ProductStep({
  mode = "store",
  busy,
  error,
  onBusy,
  onError,
  onDone,
}: {
  mode?: SellMode;
  busy: boolean;
  error: string;
  onBusy: (value: boolean) => void;
  onError: (value: string) => void;
  onDone: () => void;
}) {
  const digital = mode === "digital";
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [digitalFile, setDigitalFile] = useState<File | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const digitalInput = useRef<HTMLInputElement>(null);

  async function pickPhotos(list: FileList | null) {
    const raw = list ? [...list].filter((file) => file.type.startsWith("image/") && file.size > 0) : [];
    const next = await Promise.all(raw.slice(0, digital ? 1 : 8).map((file) => compactImageFile(file)));
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPhotos(next);
    setPreviews(next.map((file) => URL.createObjectURL(file)));
  }

  async function save() {
    const name = title.trim();
    if (!name) {
      onError(digital ? "Give your download a name." : "Give your item a name.");
      return;
    }
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount <= 0) {
      onError("Type a price, like 5000.");
      return;
    }
    if (!photos.length) {
      onError(digital ? "Add a cover photo for the shop." : "Add at least one photo of the item.");
      return;
    }
    if (digital && !digitalFile) {
      onError("Upload the file buyers will download (PDF, ZIP, etc.).");
      return;
    }

    onBusy(true);
    onError("");
    const payload = {
      title: name,
      price: amount,
      inventory: digital ? 0 : 10,
      status: "draft",
      is_digital: digital ? "1" : undefined,
    };

    try {
      let res = await createProduct(payload);
      // Session cookie can lag one tick after signup — retry once before failing.
      if (res.status === 401) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        res = await createProduct(payload);
      }
      const json = await readJson<{ error?: string; product?: { id: string }; email_verification_required?: boolean }>(
        res,
        { error: "Could not save item" },
      );
      if (res.status === 401) {
        onBusy(false);
        onError("Session expired. Log in again, then add your product.");
        window.setTimeout(() => window.location.assign("/admin/login?from=/admin/products/new"), 900);
        return;
      }
      if (!res.ok || !json.product?.id) {
        onBusy(false);
        if (json.email_verification_required) {
          onError("Verify your email first — then your products will show in the shop.");
          return;
        }
        onError(json.error || "Could not save item");
        return;
      }

      const productId = String(json.product.id);
      await uploadAndPublish(productId, photos, digitalFile);
      await fetch("/api/shop/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ complete: true }),
      });
      onBusy(false);
      onDone();
    } catch (error) {
      onBusy(false);
      onError(error instanceof Error ? error.message : "Could not save item. Check your connection and try again.");
    }
  }

  async function skip() {
    onBusy(true);
    onError("");
    void fetch("/api/shop/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ complete: true }),
    });
    onBusy(false);
    onDone();
  }

  return (
    <form
      className="onboard-fields"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label className="onboard-label">
        What are you selling?
        <input
          className="onboard-input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={digital ? "Ebook: Start a side hustle" : "Red sneakers"}
          autoComplete="off"
          autoFocus
        />
      </label>
      <label className="onboard-label">
        How much? (naira)
        <input
          className="onboard-input"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          inputMode="decimal"
          placeholder="5000"
        />
      </label>

      <button type="button" className="onboard-photo" onClick={() => photoInput.current?.click()}>
        {previews.length ? (
          <span className="onboard-photo-grid">
            {previews.map((src) => (
              <img key={src} src={src} alt="" />
            ))}
          </span>
        ) : (
          <span>{digital ? "Add a cover photo" : "Add photos of this item (you can pick several)"}</span>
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
      {photos.length > 1 ? <p className="onboard-note">{photos.length} photos selected</p> : null}

      {digital ? (
        <>
          <button type="button" className="onboard-photo onboard-photo-compact" onClick={() => digitalInput.current?.click()}>
            <span>{digitalFile ? digitalFile.name : "Upload the downloadable file (PDF, ZIP…)"}</span>
          </button>
          <input
            ref={digitalInput}
            type="file"
            accept=".pdf,.zip,.doc,.docx,.xls,.xlsx,.txt,.mp3,.mp4,application/pdf,application/zip"
            className="onboard-sr-file"
            onChange={(event) => setDigitalFile(event.target.files?.[0] || null)}
          />
        </>
      ) : null}

      {error ? <p className="onboard-error">{error}</p> : null}
      <button type="submit" className="onboard-next" disabled={busy}>
        {busy ? "Saving…" : "Put it in my shop"}
      </button>
      <button type="button" className="onboard-back" disabled={busy} onClick={() => void skip()}>
        Skip for now
      </button>
    </form>
  );
}
