"use client";

import { useEffect, useRef, useState } from "react";

export function PhotoCrop({
  file,
  aspect = 1,
  onCancel,
  onDone,
}: {
  file: File;
  aspect?: number;
  onCancel: () => void;
  onDone: (file: File) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [url, setUrl] = useState("");
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(next);
  }, [file]);

  function fit(nextZoom = zoom) {
    const frame = frameRef.current;
    const img = imgRef.current;
    if (!frame || !img?.naturalWidth) return;
    const cover = Math.max(frame.clientWidth / img.naturalWidth, frame.clientHeight / img.naturalHeight);
    img.style.width = `${img.naturalWidth * cover * nextZoom}px`;
    img.style.height = `${img.naturalHeight * cover * nextZoom}px`;
  }

  async function apply() {
    const frame = frameRef.current;
    const img = imgRef.current;
    if (!frame || !img?.naturalWidth) return;
    setBusy(true);
    const canvas = document.createElement("canvas");
    canvas.width = aspect >= 1 ? 1600 : 1200;
    canvas.height = Math.round(canvas.width / aspect);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setBusy(false);
      return;
    }
    const frameRect = frame.getBoundingClientRect();
    const imgRect = img.getBoundingClientRect();
    const scaleX = img.naturalWidth / imgRect.width;
    const scaleY = img.naturalHeight / imgRect.height;
    ctx.drawImage(
      img,
      (frameRect.left - imgRect.left) * scaleX,
      (frameRect.top - imgRect.top) * scaleY,
      frameRect.width * scaleX,
      frameRect.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    setBusy(false);
    if (!blob) return;
    const stem = file.name.replace(/\.\w+$/, "") || "photo";
    onDone(new File([blob], `${stem}.jpg`, { type: "image/jpeg" }));
  }

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4" role="dialog" aria-label="Crop photo">
      <div className="w-full max-w-xl rounded-2xl bg-white p-4 text-[#1d2433]">
        <p className="text-[16px] font-semibold">Crop photo</p>
        <p className="mt-1 text-[13px] text-[#667085]">Drag the picture and use the slider to zoom in on the part you want.</p>
        <div
          ref={frameRef}
          className="relative mx-auto mt-4 overflow-hidden bg-black"
          style={{ width: "min(100%, 520px)", aspectRatio: String(aspect) }}
        >
          {url ? (
            <img
              ref={imgRef}
              src={url}
              alt=""
              draggable={false}
              onLoad={() => fit(zoom)}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
              }}
              onPointerMove={(event) => {
                if (!drag.current) return;
                setOffset({ x: drag.current.ox + event.clientX - drag.current.x, y: drag.current.oy + event.clientY - drag.current.y });
              }}
              onPointerUp={() => {
                drag.current = null;
              }}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                maxWidth: "none",
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                touchAction: "none",
                cursor: "grab",
              }}
            />
          ) : null}
        </div>
        <label className="mt-4 block text-[13px] font-medium">
          Zoom
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            className="mt-1 w-full"
            onChange={(event) => {
              const next = Number(event.target.value);
              setZoom(next);
              fit(next);
            }}
          />
        </label>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="h-10 rounded-full border border-[#ece7f2] px-4 text-[14px]" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="h-10 rounded-full bg-[#ff751f] px-4 text-[14px] font-semibold text-white" disabled={busy} onClick={() => void apply()}>
            {busy ? "Saving…" : "Use this crop"}
          </button>
        </div>
      </div>
    </div>
  );
}
