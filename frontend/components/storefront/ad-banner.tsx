"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { storeFetch } from "@/lib/storefront/client";

const CAMPAIGN_FALLBACKS = [
  "/store/hero.png",
  "/store/ads/fashion.jpg",
  "/store/ads/editorial.jpg",
  "/store/ads/street.jpg",
  "/store/ads/boutique.jpg",
  "/store/ads/beauty.jpg",
];
const SLIDE_MS = 5500;
const QUIET_MS = 5 * 60 * 1000;

export type StoreAd = {
  id: string;
  name: string;
  slug: string;
  href: string;
  image: string;
  tagline: string;
  city: string | null;
  kind?: "store" | "brand";
  cta?: string;
};

function campaignFallback(slug: string) {
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return CAMPAIGN_FALLBACKS[hash % CAMPAIGN_FALLBACKS.length] || CAMPAIGN_FALLBACKS[0];
}

export function StoreAdBanner() {
  return (
    <Suspense fallback={null}>
      <StoreAdBannerInner />
    </Suspense>
  );
}

function StoreAdBannerInner() {
  const pathname = usePathname();
  const previewing = Boolean(useSearchParams().get("preview_template"));
  const [ads, setAds] = useState<StoreAd[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    if (previewing) return;
    let cancelled = false;
    void storeFetch("/api/shop/ads", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        const next = Array.isArray(json.ads) ? (json.ads as StoreAd[]).slice(0, 10) : [];
        setAds(next);
        setIndex(0);
      })
      .catch(() => {
        if (!cancelled) setAds([]);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, previewing]);

  useEffect(() => {
    if (!ads.length || paused) return;
    if (quiet) {
      const timer = window.setTimeout(() => {
        setIndex(0);
        setQuiet(false);
      }, QUIET_MS);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => {
      if (index >= ads.length - 1) setQuiet(true);
      else setIndex(index + 1);
    }, SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [ads.length, index, paused, quiet]);

  const current = ads[index] || null;
  const fallback = current ? campaignFallback(current.slug) : CAMPAIGN_FALLBACKS[0];
  const photo = useMemo(() => (current?.image || "").trim() || fallback, [current, fallback]);

  useEffect(() => {
    if (ads.length < 2) return;
    const next = ads[(index + 1) % ads.length];
    if (!next) return;
    const image = new window.Image();
    image.src = (next.image || "").trim() || campaignFallback(next.slug);
  }, [ads, index]);

  if (previewing || quiet || !current) return null;

  return (
    <aside className="sf-ad" aria-label="Advertisement" aria-roledescription="carousel">
      <div
        className="sf-ad-stage"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
        }}
      >
        <a
          className="sf-ad-banner"
          href={current.href}
          aria-label={current.kind === "brand" ? `Visit ${current.name}` : `Shop ${current.name}`}
          {...(current.kind === "brand" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          <span className="sf-ad-media">
            <img
              src={photo}
              alt=""
              onLoad={(event) => {
                if (event.currentTarget.naturalWidth < 16) event.currentTarget.src = fallback;
              }}
              onError={(event) => {
                if (!event.currentTarget.src.endsWith(fallback)) event.currentTarget.src = fallback;
              }}
            />
          </span>
          <span className="sf-ad-scrim" />
          <span className="sf-ad-copy">
            <span className="sf-ad-kicker">Sponsored</span>
            <span className="sf-ad-title">{current.name}</span>
            <span className="sf-ad-text">{current.tagline}</span>
            <span className="sf-ad-cta">{current.cta || (current.kind === "brand" ? "Learn more" : "Shop now")}</span>
          </span>
        </a>
      </div>
    </aside>
  );
}
