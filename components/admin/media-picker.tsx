"use client";

import { useState } from "react";

export type ProductImage = { id: string; src: string; alt?: string | null };
export type PendingMedia = { key: string; file?: File; url?: string; preview?: string };

export function MediaPicker({
  productId,
  media,
  onMedia,
  pending,
  onPending,
}: {
  productId?: string;
  media: ProductImage[];
  onMedia?: (next: ProductImage[]) => void;
  pending?: PendingMedia[];
  onPending?: (files: PendingMedia[]) => void;
}) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const queued = pending ?? [];

  async function uploadFile(file: File) {
    if (!productId) {
      onPending?.([
        ...queued,
        { key: crypto.randomUUID(), file, preview: URL.createObjectURL(file) },
      ]);
      return;
    }
    const body = new FormData();
    body.set("file", file);
    body.set("alt", file.name);
    const res = await fetch(`/api/shop/products/${productId}/media`, { method: "POST", body });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Could not upload image");
    onMedia?.([...media, json.media]);
  }

  async function addFiles(list: FileList | File[]) {
    setBusy(true);
    setError("");
    try {
      for (const file of Array.from(list)) {
        if (!file.type.startsWith("image/")) continue;
        await uploadFile(file);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload image");
    } finally {
      setBusy(false);
    }
  }

  async function addUrl() {
    const value = url.trim();
    if (!value) return;
    setBusy(true);
    setError("");
    try {
      if (!productId) {
        onPending?.([...queued, { key: crypto.randomUUID(), url: value }]);
        setUrl("");
        return;
      }
      const res = await fetch(`/api/shop/products/${productId}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value, alt: "" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not add image");
      onMedia?.([...media, json.media]);
      setUrl("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add image");
    } finally {
      setBusy(false);
    }
  }

  async function removeSaved(id: string) {
    if (!productId) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/shop/products/${productId}/media`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not remove image");
      onMedia?.(media.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove image");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold">Photos</h2>
        {busy ? <span className="text-[12px] text-muted">Saving…</span> : null}
      </div>
      {error ? <p className="text-[13px] text-danger">{error}</p> : null}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {media.map((item, index) => (
          <figure key={item.id} className="relative overflow-hidden rounded-lg bg-[#f1f1f1]">
            <img src={item.src} alt={item.alt || `Product image ${index + 1}`} className="aspect-square w-full object-cover" />
            <button
              type="button"
              className="absolute top-2 right-2 min-h-11 rounded-full bg-white/90 px-3 text-[12px] font-medium shadow"
              onClick={() => void removeSaved(item.id)}
            >
              Remove
            </button>
          </figure>
        ))}
        {queued.map((item) => (
          <figure key={item.key} className="relative overflow-hidden rounded-lg bg-[#f1f1f1]">
            {item.preview || item.url ? (
              <img src={item.preview || item.url} alt="" className="aspect-square w-full object-cover" />
            ) : null}
            <button
              type="button"
              className="absolute top-2 right-2 min-h-11 rounded-full bg-white/90 px-3 text-[12px] font-medium shadow"
              onClick={() => onPending?.(queued.filter((entry) => entry.key !== item.key))}
            >
              Remove
            </button>
          </figure>
        ))}
        <label className="col-span-2 grid min-h-[132px] w-full cursor-pointer place-items-center rounded-lg border border-dashed border-[#8a8a8a] bg-[#fafafa] px-3 py-6 text-center text-[15px] sm:col-span-1 md:text-[13px]">
          <span>
            <span className="block font-medium">{productId ? "Add a photo" : "Add a photo"}</span>
            <span className="mt-1 block text-muted">Tap to pick from your phone</span>
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/*"
            multiple
            className="sr-only"
            onChange={(event) => {
              if (event.target.files?.length) void addFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      <details className="text-[13px]">
        <summary className="cursor-pointer text-muted">Paste a photo link instead</summary>
        <div className="mt-2 flex flex-col gap-2">
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            className="p-input"
            placeholder="https://…"
            inputMode="url"
          />
          <button type="button" className="p-btn p-btn-secondary w-full" disabled={busy || !url.trim()} onClick={() => void addUrl()}>
            Add photo
          </button>
        </div>
      </details>
    </div>
  );
}

export async function uploadPendingMedia(productId: string, items: PendingMedia[]) {
  for (const item of items) {
    if (item.url) {
      const res = await fetch(`/api/shop/products/${productId}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: item.url }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || "Could not add image");
      }
      continue;
    }
    if (!item.file) continue;
    const body = new FormData();
    body.set("file", item.file);
    body.set("alt", item.file.name);
    const res = await fetch(`/api/shop/products/${productId}/media`, { method: "POST", body });
    if (!res.ok) {
      const json = await res.json();
      throw new Error(json.error || "Could not upload image");
    }
  }
}
