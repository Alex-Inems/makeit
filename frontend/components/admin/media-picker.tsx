"use client";

import { useEffect, useState } from "react";
import { PhotoCrop } from "@/components/admin/photo-crop";

export type ProductImage = { id: string; src: string; alt?: string | null; media_type?: string | null };

function isVideo(item: { src?: string; media_type?: string | null }) {
  return item.media_type === "video" || /\.(mp4|webm)(\?|#|$)/i.test(item.src || "");
}
export type PendingMedia = { key: string; file?: File; url?: string; preview?: string };

function withCacheBust(src: string) {
  if (!src || src.startsWith("blob:") || src.startsWith("data:")) return src;
  try {
    const url = new URL(src, typeof window !== "undefined" ? window.location.origin : "http://localhost");
    url.searchParams.set("v", String(Date.now()));
    return url.toString();
  } catch {
    return `${src}${src.includes("?") ? "&" : "?"}v=${Date.now()}`;
  }
}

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
  const [items, setItems] = useState(media);
  const [uploading, setUploading] = useState<Array<{ key: string; preview: string }>>([]);
  const [cropQueue, setCropQueue] = useState<File[]>([]);
  const queued = pending ?? [];

  useEffect(() => {
    setItems(media);
  }, [media]);

  async function uploadFile(file: File) {
    if (!productId) {
      onPending?.([
        ...queued,
        { key: crypto.randomUUID(), file, preview: URL.createObjectURL(file) },
      ]);
      return;
    }
    const key = crypto.randomUUID();
    const preview = URL.createObjectURL(file);
    setUploading((current) => [...current, { key, preview }]);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("alt", file.name);
      const res = await fetch(`/api/shop/products/${productId}/media`, { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not upload image");
      const saved = json.media as ProductImage;
      setItems((current) => {
        const next = [
          ...current.filter((item) => item.id !== saved.id),
          { ...saved, src: withCacheBust(saved.src || preview) },
        ];
        onMedia?.(next);
        return next;
      });
    } finally {
      setUploading((current) => current.filter((item) => item.key !== key));
      URL.revokeObjectURL(preview);
    }
  }

  function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    const videos = files.filter((file) => file.type.startsWith("video/") || /\.(mp4|webm)$/i.test(file.name));
    const images = files.filter((file) => file.type.startsWith("image/"));
    if (videos.length) void addVideos(videos);
    if (images.length) setCropQueue((current) => [...current, ...images]);
  }

  async function addVideos(files: File[]) {
    setBusy(true);
    setError("");
    try {
      for (const file of files) await uploadFile(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload video");
    } finally {
      setBusy(false);
    }
  }

  async function addCropped(file: File) {
    setBusy(true);
    setError("");
    try {
      await uploadFile(file);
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
      const saved = json.media as ProductImage;
      setItems((current) => {
        const next = [...current, { ...saved, src: withCacheBust(saved.src || value) }];
        onMedia?.(next);
        return next;
      });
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
      setItems((current) => {
        const next = current.filter((item) => item.id !== id);
        onMedia?.(next);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove image");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold">Photos and videos</h2>
        {busy ? <span className="text-[12px] text-muted">Saving…</span> : null}
      </div>
      {error ? <p className="text-[13px] text-danger">{error}</p> : null}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {items.map((item, index) => (
          <figure key={item.id} className="relative overflow-hidden rounded-lg bg-[#f1f1f1]">
            {isVideo(item) ? (
              <video src={item.src} className="aspect-square w-full object-cover" muted playsInline preload="metadata" />
            ) : (
              <img
                src={item.src}
                alt={item.alt || `Product image ${index + 1}`}
                className="aspect-square w-full object-cover"
                loading="eager"
                decoding="async"
              />
            )}
            <button
              type="button"
              className="absolute top-2 right-2 min-h-11 rounded-full bg-white/90 px-3 text-[12px] font-medium shadow"
              onClick={() => void removeSaved(item.id)}
            >
              Remove
            </button>
          </figure>
        ))}
        {uploading.map((item) => (
          <figure key={item.key} className="relative overflow-hidden rounded-lg bg-[#f1f1f1]">
            <img src={item.preview} alt="" className="aspect-square w-full object-cover opacity-80" />
            <span className="absolute inset-x-0 bottom-0 bg-black/50 px-2 py-1 text-center text-[11px] text-white">Uploading…</span>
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
        <label className="col-span-2 grid min-h-[88px] w-full cursor-pointer place-items-center rounded-lg border border-dashed border-[#8a8a8a] bg-[#fafafa] px-3 py-4 text-center text-[14px] sm:col-span-1 sm:min-h-[132px] sm:py-6 md:text-[13px]">
          <span>
            <span className="block font-medium">Add a video</span>
            <span className="mt-1 block text-[12px] text-muted">MP4 or WEBM, up to 50MB</span>
          </span>
          <input
            type="file"
            accept="video/mp4,video/webm,.mp4,.webm"
            className="sr-only"
            onChange={(event) => {
              if (event.target.files?.length) void addFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
        <label className="col-span-2 grid min-h-[88px] w-full cursor-pointer place-items-center rounded-lg border border-dashed border-[#8a8a8a] bg-[#fafafa] px-3 py-4 text-center text-[14px] sm:col-span-1 sm:min-h-[132px] sm:py-6 md:text-[13px]">
          <span>
            <span className="block font-medium">Add a photo</span>
            <span className="mt-1 block text-[12px] text-muted">Camera or gallery</span>
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/*"
            capture="environment"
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
      {cropQueue[0] ? (
        <PhotoCrop
          file={cropQueue[0]}
          aspect={1}
          onCancel={() => setCropQueue((current) => current.slice(1))}
          onDone={(file) => {
            setCropQueue((current) => current.slice(1));
            void addCropped(file);
          }}
        />
      ) : null}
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
