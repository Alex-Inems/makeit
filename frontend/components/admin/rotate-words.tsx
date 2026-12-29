"use client";

import { useEffect, useState } from "react";

export function RotateWords({ words }: { words: string[] }) {
  const first = words[0] || "";
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(first);
  const [deleting, setDeleting] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduceMotion || words.length === 0) return;
    const word = words[index % words.length] || "";

    if (!deleting && text === word) {
      const pause = window.setTimeout(() => setDeleting(true), 1400);
      return () => window.clearTimeout(pause);
    }

    if (deleting && text === "") {
      setDeleting(false);
      setIndex((current) => (current + 1) % words.length);
      return;
    }

    const tick = window.setTimeout(() => {
      setText(deleting ? word.slice(0, Math.max(0, text.length - 1)) : word.slice(0, text.length + 1));
    }, deleting ? 36 : 70);
    return () => window.clearTimeout(tick);
  }, [deleting, index, reduceMotion, text, words]);

  if (reduceMotion) return <span>{words.join(", ")}</span>;

  return (
    <span className="dash-rotate">
      <span>{text || "\u00a0"}</span>
      <span className="dash-rotate-caret" aria-hidden="true" />
    </span>
  );
}
