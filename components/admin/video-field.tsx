"use client";

import { useRef, useState } from "react";
import { captureVideoPoster } from "@/lib/storefront/video-poster";
import { parseHomeVideo } from "@/lib/storefront/video";

export function VideoField({
  url,
  poster,
  onChange,
}: {
  url: string;
  poster: string;
  onChange: (next: { url: string; poster: string }) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const parsed = parseHomeVideo(url);

  async function onFile(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    body.set("kind", "video");
    const preview = await captureVideoPoster(file);
    if (preview) body.set("poster", preview);
    const res = await fetch("/api/shop/brand/media", { method: "POST", body });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not upload video");
      return;
    }
    onChange({ url: json.url, poster: json.poster || "" });
  }

  return (
    <div>
      <p className="mb-2 text-[15px] font-medium md:text-[13px]">Shop video</p>
      <p className="mb-2 text-[13px] leading-snug text-muted">Paste a YouTube link, or upload an MP4. Shoppers tap play. They cannot download it.</p>
      <input
        className="p-input"
        value={url}
        onChange={(event) => onChange({ url: event.target.value.trim(), poster })}
        placeholder="https://youtube.com/… or upload below"
      />
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="p-btn p-btn-secondary w-full sm:w-auto" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Uploading…" : "Upload video"}
        </button>
        {url ? (
          <button type="button" className="p-btn w-full sm:w-auto" onClick={() => onChange({ url: "", poster: "" })}>
            Remove
          </button>
        ) : null}
      </div>
      <input ref={input} type="file" accept="video/mp4,video/webm" className="onboard-sr-file" onChange={(event) => void onFile(event.target.files?.[0] || null)} />
      {parsed ? (
        <p className="mt-2 text-[12px] text-muted">
          Ready: {parsed.kind === "youtube" ? "YouTube" : parsed.kind === "vimeo" ? "Vimeo" : "uploaded clip"}
        </p>
      ) : null}
      {error ? <p className="mt-1 text-[12px] text-danger">{error}</p> : null}
    </div>
  );
}
