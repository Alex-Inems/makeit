"use client";

import { useEffect, useRef, useState } from "react";
import type { StoreBrand } from "@/lib/storefront/model";
import { brandCopy, scrollToHash } from "@/lib/storefront/defaults";

const FALLBACK_AD_IMAGE = "/store/hero.png";

export function StoreAdBanner({ brand, image }: { brand: StoreBrand; image?: string }) {
  const copy = brandCopy(brand);
  const preferred = brand.banner_url.trim() || (image || "").trim() || FALLBACK_AD_IMAGE;
  const [photo, setPhoto] = useState(preferred);
  const imgRef = useRef<HTMLImageElement>(null);

  function fallbackPhoto() {
    setPhoto((current) => (current === FALLBACK_AD_IMAGE ? current : FALLBACK_AD_IMAGE));
  }

  useEffect(() => {
    setPhoto(preferred);
  }, [preferred]);

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0 && img.naturalWidth < 8) fallbackPhoto();
  }, [photo]);

  return (
    <aside className="sf-ad" aria-label="Advertisement">
      <p className="sf-ad-kicker">Advertisement</p>
      <a className="sf-ad-banner" href={copy.ctaUrl} onClick={(event) => scrollToHash(event, copy.ctaUrl)}>
        <span className="sf-ad-media">
          <img
            ref={imgRef}
            src={photo}
            alt=""
            onError={fallbackPhoto}
            onLoad={(event) => {
              if (event.currentTarget.naturalWidth < 8) fallbackPhoto();
            }}
          />
        </span>
        <span className="sf-ad-copy">
          <span className="sf-ad-title">Featured this week</span>
          <span className="sf-ad-text">
            {brand.name} is promoting new picks. Browse the collection and order in a few taps.
          </span>
          <span className="sf-ad-cta">{copy.ctaLabel}</span>
        </span>
      </a>
    </aside>
  );
}
