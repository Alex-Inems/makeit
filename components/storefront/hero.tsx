"use client";

import type { StoreBrand } from "@/lib/storefront/model";
import { whatsappHref } from "@/lib/storefront/model";
import {
  DEFAULT_CLOSER_BODY,
  DEFAULT_CLOSER_TITLE,
  brandCopy,
  scrollToHash,
} from "@/lib/storefront/defaults";

export function StoreHero({ brand }: { brand: StoreBrand }) {
  const copy = brandCopy(brand);
  const photo = brand.banner_url.trim();
  const badge = brand.city ? `From ${brand.city}` : "Limited time!";

  return (
    <section className={`sf-promo${photo ? " has-photo" : " has-art"}`} aria-labelledby="store-hero-heading">
      <div className="sf-promo-media" aria-hidden={photo ? undefined : true}>
        {photo ? <img src={photo} alt="" fetchPriority="high" /> : <div className="sf-promo-art" />}
      </div>
      <div className="sf-promo-panel">
        <div className="sf-promo-body">
          <p className="sf-promo-badge">{badge}</p>
          <h1 id="store-hero-heading">{brand.name}</h1>
          <p className="sf-promo-tagline">{copy.tagline}</p>
          <a className="sf-promo-claim" href={copy.ctaUrl} onClick={(event) => scrollToHash(event, copy.ctaUrl)}>
            {copy.ctaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}

export function StoreCloser({ brand }: { brand: StoreBrand }) {
  const copy = brandCopy(brand);
  const whatsapp = whatsappHref(brand.phone, `Hello, I want to order from ${brand.name}`);
  const photo = brand.banner_url.trim();

  return (
    <section className={`sf-promo sf-promo-closer${photo ? " has-photo" : " has-art"}`} aria-labelledby="store-closer-heading">
      <div className="sf-promo-media" aria-hidden={photo ? undefined : true}>
        {photo ? <img src={photo} alt="" loading="lazy" /> : <div className="sf-promo-art" />}
      </div>
      <div className="sf-promo-panel">
        <div className="sf-promo-body">
          <p className="sf-promo-badge">Ready?</p>
          <h2 id="store-closer-heading">{DEFAULT_CLOSER_TITLE}</h2>
          <p className="sf-promo-tagline">{DEFAULT_CLOSER_BODY}</p>
          <div className="sf-promo-actions">
            <a className="sf-promo-claim" href={copy.ctaUrl} onClick={(event) => scrollToHash(event, copy.ctaUrl)}>
              {copy.ctaLabel}
            </a>
            {whatsapp ? (
              <a className="sf-promo-wa" href={whatsapp} rel="noopener noreferrer">
                WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
