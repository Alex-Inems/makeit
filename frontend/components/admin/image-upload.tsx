"use client";

import { useRef, useState } from "react";
import { PhotoCrop } from "@/components/admin/photo-crop";

export function ImageUpload({
  label,
  hint,
  value,
  kind,
  name,
  onUrl,
}: {
  label: string;
  hint?: string;
  value: string;
  kind: "logo" | "banner";
  name?: string;
  onUrl: (url: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cropFile, setCropFile] = useState<File | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    body.set("kind", kind);
    const res = await fetch("/api/shop/brand/media", { method: "POST", body });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not upload");
      return;
    }
    onUrl(json.url);
  }

  return (
    <div className="relative">
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <p className="mb-2 text-[15px] font-medium md:text-[13px]">{label}</p>
      <button type="button" className={`onboard-photo${kind === "banner" ? " is-banner" : " is-logo"}`} onClick={() => input.current?.click()}>
        {value ? <img src={value} alt="" /> : <span>{busy ? "Uploading…" : hint || "Tap to add a photo"}</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="onboard-sr-file"
        onChange={(event) => {
          const file = event.target.files?.[0] || null;
          event.target.value = "";
          if (file) setCropFile(file);
        }}
      />
      {cropFile ? (
        <PhotoCrop
          file={cropFile}
          aspect={kind === "banner" ? 16 / 9 : 1}
          onCancel={() => setCropFile(null)}
          onDone={(file) => {
            setCropFile(null);
            void upload(file);
          }}
        />
      ) : null}
      {error ? <p className="mt-1 text-[12px] text-danger">{error}</p> : null}
    </div>
  );
}
