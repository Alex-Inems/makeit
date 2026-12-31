"use client";

import { useEffect, useState } from "react";

const BEATS = ["CREATE", "MANAGE", "GROW"];
const STORY_MS = 2200;

export function AuthEnterScreen({
  mode = "story",
  onComplete,
}: {
  mode?: "story" | "hold";
  onComplete?: () => void;
}) {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const wait = mode === "hold" ? 400 : reduceMotion ? 900 : STORY_MS;
    const done = window.setTimeout(() => onComplete?.(), wait);
    return () => window.clearTimeout(done);
  }, [mode, onComplete, reduceMotion]);

  if (mode === "hold") {
    return (
      <main className="auth-enter" aria-hidden="true">
        <div className="auth-enter-stage">
          <div className="auth-enter-logo">
            <img src="/yangaa-logo.png" alt="" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-enter" aria-live="polite">
      <div className="auth-enter-stage">
        <div className="auth-enter-logo">
          <img src="/yangaa-logo.png" alt="Yangaa" />
        </div>
        <h1 className="auth-enter-words">
          {BEATS.map((word) => (
            <span key={word}>{word}</span>
          ))}
        </h1>
      </div>
    </main>
  );
}
