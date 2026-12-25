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

export function ShareShop({ url, name }: { url: string; name: string }) {
  const [copied, setCopied] = useState("");
  const [more, setMore] = useState(false);
  const text = `Shop ${name}`;
  const link = url || (typeof window !== "undefined" ? window.location.origin : "");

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
    <div>
      <p className="text-[16px] font-semibold md:text-[15px]">Share your shop</p>
      <p className="mt-1 break-all text-[13px] text-muted">{link}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className="p-btn p-btn-primary col-span-2 w-full" onClick={() => void nativeShare()}>
          Share
        </button>
        <button type="button" className="p-btn p-btn-secondary w-full" onClick={() => void copy()}>
          Copy link
        </button>
        <a className="p-btn p-btn-secondary w-full" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`} target="_blank" rel="noreferrer">
          WhatsApp
        </a>
        <button type="button" className="p-btn p-btn-secondary col-span-2 w-full" onClick={() => setMore((value) => !value)}>
          {more ? "Less" : "More apps"}
        </button>
      </div>
      {more ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {MORE.map((network) => (
            <a key={network.id} className="p-btn p-btn-secondary w-full" href={network.href(link, text)} target="_blank" rel="noreferrer">
              {network.label}
            </a>
          ))}
        </div>
      ) : null}
      {copied ? <p className="mt-2 text-[13px] text-accent">{copied}</p> : null}
    </div>
  );
}
