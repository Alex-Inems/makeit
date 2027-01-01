"use client";

import { useEffect } from "react";

type Fbq = ((...args: unknown[]) => void) & { loaded?: boolean };

export function MetaPixel({ pixelId }: { pixelId?: string }) {
  useEffect(() => {
    const id = String(pixelId || "").trim();
    if (!/^\d{5,20}$/.test(id)) return;
    const win = window as Window & { fbq?: Fbq; _fbq?: Fbq };
    if (!win.fbq) {
      const fbq: Fbq = function (...args: unknown[]) {
        const queue = (fbq as Fbq & { queue?: unknown[][] }).queue || ((fbq as Fbq & { queue?: unknown[][] }).queue = []);
        queue.push(args);
      };
      win.fbq = fbq;
      win._fbq = fbq;
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);
    }
    win.fbq("init", id);
    win.fbq("track", "PageView");
  }, [pixelId]);
  return null;
}
