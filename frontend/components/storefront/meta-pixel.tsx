"use client";

import { useEffect } from "react";

type Fbq = ((...args: unknown[]) => void) & { queue?: unknown[][]; loaded?: boolean };

export function MetaPixel({
  pixelId,
  tiktokPixelId,
  gtmId,
}: {
  pixelId?: string;
  tiktokPixelId?: string;
  gtmId?: string;
}) {
  useEffect(() => {
    const id = String(pixelId || "").trim();
    if (!/^\d{5,20}$/.test(id)) return;
    const win = window as Window & { fbq?: Fbq; _fbq?: Fbq };
    if (!win.fbq) {
      const fbq: Fbq = function (...args: unknown[]) {
        const queue = fbq.queue || (fbq.queue = []);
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

  useEffect(() => {
    const id = String(tiktokPixelId || "").trim();
    if (!/^[A-Za-z0-9]{8,32}$/.test(id)) return;
    const win = window as Window & { ttq?: { load: (pixel: string) => void; page: () => void; track: (...args: unknown[]) => void } };
    if (win.ttq) {
      win.ttq.load(id);
      win.ttq.page();
      return;
    }
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(id)}&lib=ttq`;
    script.onload = () => {
      const ttq = (window as Window & { ttq?: { load: (pixel: string) => void; page: () => void } }).ttq;
      ttq?.load(id);
      ttq?.page();
    };
    document.head.appendChild(script);
  }, [tiktokPixelId]);

  useEffect(() => {
    const id = String(gtmId || "").trim().toUpperCase();
    if (!/^GTM-[A-Z0-9]+$/.test(id)) return;
    const win = window as Window & { dataLayer?: unknown[] };
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
  }, [gtmId]);

  return null;
}

export function trackStorePurchase(order: { id: string; total_price?: number; currency?: string }) {
  const value = Number(order.total_price || 0) / 100;
  const currency = order.currency || "NGN";
  const key = `pixel-purchase-${order.id}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");
  const win = window as Window & {
    fbq?: (...args: unknown[]) => void;
    ttq?: { track: (...args: unknown[]) => void };
    dataLayer?: unknown[];
  };
  win.fbq?.("track", "Purchase", { value, currency }, { eventID: order.id });
  win.ttq?.track("CompletePayment", { value, currency, event_id: order.id });
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ event: "purchase", ecommerce: { transaction_id: order.id, value, currency } });
  const fbp = document.cookie.split("; ").find((row) => row.startsWith("_fbp="))?.split("=")[1] || "";
  const fbc = document.cookie.split("; ").find((row) => row.startsWith("_fbc="))?.split("=")[1] || "";
  void fetch("/api/shop/pixels", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order_id: order.id, fbp, fbc, source_url: window.location.href }),
  }).catch(() => undefined);
}
