"use client";

import { useEffect, useState } from "react";

function useLoop(length: number, hold = 2400) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) {
      setStep(length);
      return;
    }
    let current = 0;
    let timer = 0;
    const tick = () => {
      current += 1;
      if (current <= length) {
        setStep(current);
        timer = window.setTimeout(tick, 920);
        return;
      }
      timer = window.setTimeout(() => {
        current = 0;
        setStep(0);
        timer = window.setTimeout(tick, 420);
      }, hold);
    };
    timer = window.setTimeout(tick, 500);
    return () => window.clearTimeout(timer);
  }, [hold, length]);

  return step;
}

const WHATSAPP = [
  { side: "them", text: "Do you have the tote in black?" },
  { side: "us", text: "Yes. Order it from the shop link." },
  {
    side: "us",
    text: "Open store",
    button: true,
    preview: { image: "/landing/look-fashion.jpg", title: "Black tote", detail: "Ada’s store · Ready to order" },
  },
  { side: "them", text: "Done. I just paid." },
] as const;

const INBOX = [
  { side: "them", text: "Hi, is the shea butter still in stock?" },
  { side: "us", text: "Yes. Tap below to pick a size." },
  {
    side: "us",
    text: "Shop now",
    button: true,
    preview: { image: "/landing/look-beauty.jpg", title: "Shea butter", detail: "In stock · Pick a size" },
  },
  { side: "them", text: "Perfect. Ordering it now." },
] as const;

export function LinkPreview({
  label,
  image,
  title,
  detail,
}: {
  label: string;
  image: string;
  title: string;
  detail: string;
}) {
  return (
    <>
      <span className="land-link-card">
        <img src={image} alt="" />
        <span>
          <strong>{title}</strong>
          <span>{detail}</span>
        </span>
      </span>
      <span className="land-link-label">{label}</span>
    </>
  );
}

export function WhatsAppPhone() {
  const step = useLoop(WHATSAPP.length);
  return (
    <div className="land-phone-mock" aria-hidden="true">
      <div className="land-phone-notch" />
      <div className="land-phone-top">
        <img src="/landing/avatar-ada.jpg" alt="" />
        <div>
          <strong>Ada</strong>
          <span>WhatsApp · Active now</span>
        </div>
      </div>
      <div className="land-phone-thread">
        {WHATSAPP.map((line, index) => (
          <div
            key={line.text}
            className={`land-phone-msg${line.side === "us" ? " is-me" : ""}${index < step ? " is-in" : ""}${"button" in line && line.button ? " is-btn" : ""}`}
          >
            {"button" in line && line.button ? (
              <LinkPreview label={line.text} image={line.preview.image} title={line.preview.title} detail={line.preview.detail} />
            ) : (
              line.text
            )}
          </div>
        ))}
      </div>
      <div className="land-phone-input">Message</div>
    </div>
  );
}

export function InboxPhone() {
  const step = useLoop(INBOX.length, 2800);
  return (
    <div className="land-phone-mock land-phone-mock-lg" aria-hidden="true">
      <div className="land-phone-notch" />
      <div className="land-phone-top">
        <img src="/landing/avatar.jpg" alt="" />
        <div>
          <strong>Tunde</strong>
          <span>Shop chat · Active now</span>
        </div>
      </div>
      <img className="land-phone-photo" src="/landing/look-beauty.jpg" alt="" />
      <div className="land-phone-thread">
        {INBOX.map((line, index) => (
          <div
            key={line.text}
            className={`land-phone-msg${line.side === "us" ? " is-me" : ""}${index < step ? " is-in" : ""}${"button" in line && line.button ? " is-btn" : ""}`}
          >
            {"button" in line && line.button ? (
              <LinkPreview label={line.text} image={line.preview.image} title={line.preview.title} detail={line.preview.detail} />
            ) : (
              line.text
            )}
          </div>
        ))}
      </div>
      <div className="land-phone-input">Message</div>
    </div>
  );
}
