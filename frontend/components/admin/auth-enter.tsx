"use client";

import { useEffect, useState } from "react";

const BEATS = [
  {
    word: "CREATE",
    kind: "create" as const,
  },
  {
    word: "MANAGE",
    kind: "manage" as const,
    items: ["Products", "Inventory", "Orders", "Customers", "Finances"],
  },
  {
    word: "GROW",
    kind: "grow" as const,
    items: ["Marketing", "Advertising", "Analytics", "Sales"],
  },
];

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
  const [showScene, setShowScene] = useState(false);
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
      setShowScene(true);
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

    const beat = BEATS[index];
    if (!beat) {
      setLogo(true);
      return;
    }

    if (!deleting && text === beat.word) {
      setShowScene(true);
      const pause = window.setTimeout(() => {
        setShowScene(false);
        setDeleting(true);
      }, 1500);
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
      setText(deleting ? beat.word.slice(0, Math.max(0, text.length - 1)) : beat.word.slice(0, text.length + 1));
    }, deleting ? 34 : 68);
    return () => window.clearTimeout(tick);
  }, [deleting, index, logo, mode, mounted, onComplete, reduceMotion, text]);

  const beat = BEATS[index];

  return (
    <main className="auth-enter" aria-live="polite">
      {logo || (mounted && mode === "hold") ? (
        <div className="auth-enter-logo">
          <img src="/yangaa-logo.png" alt="" />
          <p>Yangaa</p>
        </div>
      ) : (
        <>
          <p className="auth-enter-kicker">Yangaa</p>
          <h1 className="auth-enter-word">
            <span>{text || "\u00a0"}</span>
            <span className="auth-enter-caret" aria-hidden="true" />
          </h1>
          <div className={`auth-enter-scene${showScene ? " is-on" : ""}`}>
            {beat?.kind === "create" ? (
              <article className="auth-enter-store">
                <div className="auth-enter-store-hero" />
                <div className="auth-enter-store-body">
                  <strong>Kora Studio</strong>
                  <span>kora-studio.yangaa.store</span>
                  <div className="auth-enter-store-grid">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              </article>
            ) : (
              <ul className="auth-enter-chips">
                {(beat?.items || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </main>
  );
}
