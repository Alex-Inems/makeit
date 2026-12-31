"use client";

import { useEffect, useState } from "react";

const LINE = "Create. Manage. Grow.";
const TYPE_MS = 72;
const READ_MS = 700;

export function AuthEnterScreen({
  mode = "story",
  onComplete,
}: {
  mode?: "story" | "hold";
  onComplete?: () => void;
}) {
  const [text, setText] = useState("");
  const [reduceMotion, setReduceMotion] = useState(false);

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
    if (reduceMotion) {
      const done = window.setTimeout(() => onComplete?.(), 900);
      return () => window.clearTimeout(done);
    }
    if (text.length < LINE.length) {
      const tick = window.setTimeout(() => setText(LINE.slice(0, text.length + 1)), TYPE_MS);
      return () => window.clearTimeout(tick);
    }
    const done = window.setTimeout(() => onComplete?.(), READ_MS);
    return () => window.clearTimeout(done);
  }, [mode, onComplete, reduceMotion, text]);

  if (mode === "hold") {
    return <main className="auth-enter" aria-hidden="true" />;
  }

  const shown = reduceMotion ? LINE : text;

  return (
    <main className="auth-enter" aria-live="polite">
      <div className="auth-enter-stage">
        <h1 className="auth-enter-words">
          <span>{shown || "\u00a0"}</span>
          <span className="auth-enter-caret" aria-hidden="true" />
        </h1>
      </div>
    </main>
  );
}
