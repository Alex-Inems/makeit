"use client";

import { useRef, useState } from "react";
import { uploadPendingMedia } from "@/components/admin/media-picker";
import { readJson } from "@/lib/http/json";

export function ProductStep({
  busy,
  error,
  onBusy,
  onError,
  onDone,
}: {
  busy: boolean;
  error: string;
  onBusy: (value: boolean) => void;
  onError: (value: string) => void;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function pickFile(next: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(next ? URL.createObjectURL(next) : "");
  }

  async function save() {
    const name = title.trim();
    if (!name) {
      onError("Give your item a name.");
      return;
    }
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount <= 0) {
      onError("Type a price, like 5000.");
      return;
    }
    if (!file) {
      onError("Add a photo of the item.");
      return;
    }
    onBusy(true);
    onError("");
    const res = await fetch("/api/shop/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: name, price: amount, inventory: 10, status: "draft" }),
    });
    const json = await readJson<{ error?: string; product?: { id: string } }>(res, { error: "Could not save item" });
    if (!res.ok || !json.product?.id) {
      onBusy(false);
      onError(json.error || "Could not save item");
      return;
    }
    try {
      await uploadPendingMedia(json.product.id, [{ key: "first", file, preview }]);
    } catch {
      onBusy(false);
      onError("The photo did not upload. Try another picture.");
      return;
    }
    const live = await fetch(`/api/shop/products/${json.product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    });
    if (!live.ok) {
      onBusy(false);
      onError("Add a photo before this item can go in your shop.");
      return;
    }
    await fetch("/api/shop/onboarding", {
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
    await fetch("/api/shop/onboarding", {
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
        What are you selling?
        <input
          className="onboard-input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Red sneakers"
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
      <button type="button" className="onboard-photo" onClick={() => input.current?.click()}>
        {preview ? <img src={preview} alt="" /> : <span>Add a photo</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="onboard-sr-file"
        onChange={(event) => pickFile(event.target.files?.[0] || null)}
      />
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
