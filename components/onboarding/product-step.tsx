"use client";

import { useRef, useState } from "react";
import { readJson } from "@/lib/http/json";
import type { SellMode } from "@/lib/shop/onboarding";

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

  function pickPhotos(list: FileList | null) {
    const next = list ? [...list].filter((file) => file.type.startsWith("image/") && file.size > 0) : [];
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
    const body = new FormData();
    body.set("title", name);
    body.set("price", String(amount));
    body.set("inventory", digital ? "0" : "10");
    body.set("status", "active");
    if (digital) body.set("is_digital", "1");
    for (const photo of photos) body.append("images", photo);
    if (digitalFile) body.set("digital", digitalFile);
    const res = await fetch("/api/shop/products", { method: "POST", body });
    const json = await readJson<{ error?: string; product?: { id: string } }>(res, { error: "Could not save item" });
    if (!res.ok || !json.product?.id) {
      onBusy(false);
      onError(json.error || "Could not save item");
      return;
    }
    // Don't block UI on onboarding flag or media uploads.
    void fetch("/api/shop/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ complete: true }),
    });
    onBusy(false);
    onDone();
  }

  async function skip() {
    onBusy(true);
    onError("");
    void fetch("/api/shop/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
        {digital ? "What are you selling?" : "What are you selling?"}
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
        onChange={(event) => pickPhotos(event.target.files)}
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
        {busy ? "Saving…" : digital ? "Put it in my shop" : "Put it in my shop"}
      </button>
      <button type="button" className="onboard-back" disabled={busy} onClick={() => void skip()}>
        Skip for now
      </button>
    </form>
  );
}
