"use client";

import { useState } from "react";

const MORE = [
  { id: "facebook", label: "Facebook", href: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  { id: "x", label: "X", href: (url: string, text: string) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}` },
  { id: "telegram", label: "Telegram", href: (url: string, text: string) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}` },
  { id: "linkedin", label: "LinkedIn", href: (url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
  { id: "threads", label: "Threads", href: (url: string, text: string) => `https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${url}`)}` },
  { id: "email", label: "Email", href: (url: string, text: string) => `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(url)}` },
] as const;

function shopShareUrl(url: string) {
  const value = url.trim();
  if (!value) return "";
  if (typeof window === "undefined") return value.replace(/\/$/, "");
  try {
    const parsed = new URL(value, window.location.href);
    const host = parsed.hostname;
    if (host === window.location.hostname || host === "localhost" || host === "127.0.0.1") return "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}

export function ShareShop({
  url,
  name,
  title = "Share your shop",
}: {
  url: string;
  name: string;
  title?: string | null;
}) {
  const [copied, setCopied] = useState("");
  const [more, setMore] = useState(false);
  const text = `Shop ${name}`;
  const link = shopShareUrl(url);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("Link copied. Paste it anywhere.");
      window.setTimeout(() => setCopied(""), 2200);
    } catch {
      setCopied("Copy the link from the address bar");
    }
  }

  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title: text, url: link, text });
        return;
      } catch {
        return;
      }
    }
    void copy();
  }

  if (!link) return null;

  return (
    <div className="dash-share">
      {title ? <p className="dash-share-title">{title}</p> : null}
      <a className="dash-share-link" href={link} target="_blank" rel="noreferrer">
        {link}
      </a>
      <div className="dash-share-grid">
        <button type="button" className="dash-share-card" onClick={() => void nativeShare()}>
          <img src="/dashboard/share-shop.jpg?v=1" alt="" className="dash-share-image" />
          <span>Share</span>
        </button>
        <button type="button" className="dash-share-card" onClick={() => void copy()}>
          <img src="/dashboard/copy-link.jpg?v=1" alt="" className="dash-share-image" />
          <span>Copy</span>
        </button>
        <a className="dash-share-card" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`} target="_blank" rel="noreferrer">
          <img src="/dashboard/share-whatsapp.jpg?v=1" alt="" className="dash-share-image" />
          <span>WhatsApp</span>
        </a>
        <button type="button" className="dash-share-card" onClick={() => setMore((value) => !value)}>
          <img src="/dashboard/more-apps.jpg?v=1" alt="" className="dash-share-image" />
          <span>{more ? "Less" : "More"}</span>
        </button>
      </div>
      {more ? (
        <div className="dash-share-more">
          {MORE.map((network) => (
            <a key={network.id} className="dash-share-chip" href={network.href(link, text)} target="_blank" rel="noreferrer">
              {network.label}
            </a>
          ))}
        </div>
      ) : null}
      {copied ? <p className="dash-share-copied">{copied}</p> : null}
    </div>
  );
}
