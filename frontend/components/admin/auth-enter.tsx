"use client";

import { useEffect, useState } from "react";

const LINE = "Create. Manage. Grow.";
const TYPE_MS = 72;
const READ_MS = 500;
const LOGO_MS = 700;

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
            <img src="/yangaa-logo.png" alt="Yangaa" />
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
