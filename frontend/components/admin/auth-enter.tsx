"use client";

import { useEffect, useState } from "react";

const LINE = "Create. Manage. Grow.";
const TYPE_MS = 72;
const READ_MS = 500;
const LOGO_MS = 700;
const LOGO_SRC = "/yangaa-logo.png";

let readyMark = "";

function useMarkOnOrange(src: string) {
  const [url, setUrl] = useState(readyMark);

  useEffect(() => {
    if (readyMark) {
      setUrl(readyMark);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0);
      const frame = context.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = frame.data;
      const plateRed = pixels[0] ?? 0;
      const plateGreen = pixels[1] ?? 0;
      const plateBlue = pixels[2] ?? 0;
      for (let index = 0; index < pixels.length; index += 4) {
        const distance =
          Math.abs((pixels[index] ?? 0) - plateRed) +
          Math.abs((pixels[index + 1] ?? 0) - plateGreen) +
          Math.abs((pixels[index + 2] ?? 0) - plateBlue);
        if (distance <= 48) pixels[index + 3] = 0;
        else if (distance < 140) pixels[index + 3] = Math.round(((distance - 48) / 92) * 255);
      }
      context.putImageData(frame, 0, 0);
      readyMark = canvas.toDataURL("image/png");
      if (!cancelled) setUrl(readyMark);
    };
    image.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return url;
}

export function AuthEnterScreen({
  mode = "story",
  onComplete,
}: {
  mode?: "story" | "hold";
  onComplete?: () => void;
}) {
  const [text, setText] = useState("");
  const [logo, setLogo] = useState(mode === "hold");
  const [reduceMotion, setReduceMotion] = useState(false);
  const mark = useMarkOnOrange(LOGO_SRC);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (mode === "hold") {
      const done = window.setTimeout(() => onComplete?.(), 400);
      return () => window.clearTimeout(done);
    }
    if (reduceMotion && !logo) {
      const next = window.setTimeout(() => setLogo(true), 500);
      return () => window.clearTimeout(next);
    }
    if (logo) {
      const done = window.setTimeout(() => onComplete?.(), reduceMotion ? 400 : LOGO_MS);
      return () => window.clearTimeout(done);
    }
    if (text.length < LINE.length) {
      const tick = window.setTimeout(() => setText(LINE.slice(0, text.length + 1)), TYPE_MS);
      return () => window.clearTimeout(tick);
    }
    const next = window.setTimeout(() => setLogo(true), READ_MS);
    return () => window.clearTimeout(next);
  }, [logo, mode, onComplete, reduceMotion, text]);

  if (mode === "hold" || logo) {
    return (
      <main className="auth-enter" aria-hidden={mode === "hold"}>
        <div className="auth-enter-stage">
          <div className="auth-enter-logo">
            {mark ? <img src={mark} alt="Yangaa" /> : null}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-enter" aria-live="polite">
      <div className="auth-enter-stage">
        <h1 className="auth-enter-words">
          <span>{(reduceMotion ? LINE : text) || "\u00a0"}</span>
          <span className="auth-enter-caret" aria-hidden="true" />
        </h1>
      </div>
    </main>
  );
}
