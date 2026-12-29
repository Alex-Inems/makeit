"use client";

import { useEffect, useState } from "react";

const BEATS = ["CREATE", "MANAGE", "GROW"];

export function AuthEnterScreen({
  mode = "story",
  onComplete,
}: {
  mode?: "story" | "hold";
  onComplete?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [logo, setLogo] = useState(mode === "hold");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (mode === "hold") {
      const done = window.setTimeout(() => onComplete?.(), 400);
      return () => window.clearTimeout(done);
    }
    if (reduceMotion) {
      setText(BEATS[index] || "");
      if (logo) {
        const done = window.setTimeout(() => onComplete?.(), 700);
        return () => window.clearTimeout(done);
      }
      const pause = window.setTimeout(() => {
        if (index >= BEATS.length - 1) {
          setLogo(true);
          return;
        }
        setIndex((current) => current + 1);
      }, 900);
      return () => window.clearTimeout(pause);
    }
    if (logo) {
      const done = window.setTimeout(() => onComplete?.(), 900);
      return () => window.clearTimeout(done);
    }

    const word = BEATS[index];
    if (!word) {
      setLogo(true);
      return;
    }

    if (!deleting && text === word) {
      const pause = window.setTimeout(() => setDeleting(true), 900);
      return () => window.clearTimeout(pause);
    }

    if (deleting && text === "") {
      setDeleting(false);
      if (index >= BEATS.length - 1) {
        setLogo(true);
        return;
      }
      setIndex((current) => current + 1);
      return;
    }

    const tick = window.setTimeout(() => {
      setText(deleting ? word.slice(0, Math.max(0, text.length - 1)) : word.slice(0, text.length + 1));
    }, deleting ? 34 : 68);
    return () => window.clearTimeout(tick);
  }, [deleting, index, logo, mode, mounted, onComplete, reduceMotion, text]);

  return (
    <main className="auth-enter" aria-live="polite">
      <div className="auth-enter-stage">
        {logo || (mounted && mode === "hold") ? (
          <div className="auth-enter-logo">
            <img src="/yangaa-logo.png" alt="Yangaa" />
          </div>
        ) : (
          <h1 className="auth-enter-word">
            <span>{text || "\u00a0"}</span>
            <span className="auth-enter-caret" aria-hidden="true" />
          </h1>
        )}
      </div>
    </main>
  );
}
