"use client";

import { useEffect, useState } from "react";
import { LinkPreview } from "@/components/landing/demo-phones";

const SCRIPT = [
  { side: "them", text: "Is the Ankara dress still available?", avatar: true },
  { side: "us", text: "Yes. Open the shop link to order." },
  {
    side: "us",
    text: "Shop now",
    button: true,
    preview: { image: "/landing/look-fashion.jpg", title: "Ankara dress", detail: "Still available · Order from the shop" },
  },
  { side: "them", text: "Just paid. Thank you!", avatar: true },
] as const;

export function HeroChat() {
  const [visible, setVisible] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) {
      setVisible(SCRIPT.length);
      return;
    }

    let step = 0;
    let timer = 0;
    const tick = () => {
      step += 1;
      if (step <= SCRIPT.length) {
        setLeaving(false);
        setVisible(step);
        timer = window.setTimeout(tick, 980);
        return;
      }
      if (step === SCRIPT.length + 1) {
        timer = window.setTimeout(tick, 2400);
        return;
      }
      if (step === SCRIPT.length + 2) {
        setLeaving(true);
        timer = window.setTimeout(tick, 380);
        return;
      }
      step = 0;
      setVisible(0);
      setLeaving(false);
      timer = window.setTimeout(tick, 420);
    };
    timer = window.setTimeout(tick, 640);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className={`land-hero-chat${leaving ? " is-leaving" : ""}`} aria-hidden="true">
      {SCRIPT.map((line, index) => (
        <div
          key={line.text}
          className={`land-hero-row${line.side === "us" ? " is-me" : ""}${index < visible ? " is-in" : ""}`}
        >
          {line.side === "them" ? <img src="/landing/avatar-ada.jpg" alt="" /> : null}
          <div className={`land-hero-bubble${line.side === "us" ? " is-me" : ""}${"button" in line && line.button ? " is-btn" : ""}`}>
            {"button" in line && line.button ? (
              <LinkPreview label={line.text} image={line.preview.image} title={line.preview.title} detail={line.preview.detail} />
            ) : (
              line.text
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
