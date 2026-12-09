"use client";

import { useState } from "react";
import type { StoreBrand } from "@/lib/storefront/model";
import { whatsappHref } from "@/lib/storefront/model";
import {
  DEFAULT_CLOSER_BODY,
  DEFAULT_CLOSER_TITLE,
  brandCopy,
  scrollToHash,
} from "@/lib/storefront/defaults";

export function StoreHero({ brand, image = "" }: { brand: StoreBrand; image?: string }) {
  const [expanded, setExpanded] = useState(false);
  const copy = brandCopy(brand);
  const long = copy.description.length > 180;
  const photo = brand.banner_url.trim() || image.trim();
  const whatsapp = whatsappHref(brand.phone, `Hello, I want to order from ${brand.name}`);

  return (
    <section className={`sf-hero${photo ? " has-photo" : " has-art"}`} aria-labelledby="store-hero-heading">
      {photo ? (
        <div className="sf-hero-media">
          <img src={photo} alt="" fetchPriority="high" />
        </div>
      ) : (
        <div className="sf-hero-media sf-hero-art" aria-hidden="true" />
      )}
      <div className="sf-hero-scrim" aria-hidden="true" />
      <div className="sf-hero-body">
        <p className="sf-hero-kicker">{copy.kicker}</p>
        <h1 id="store-hero-heading">{brand.name}</h1>
        <p className="sf-hero-tagline">{copy.tagline}</p>
        {brand.description.trim() ? (
          <div>
            <p className={`sf-hero-desc${expanded || !long ? "" : " is-collapsed"}`}>{copy.description}</p>
            {long ? (
              <button type="button" className="sf-link" onClick={() => setExpanded((value) => !value)}>
                {expanded ? "Read less" : "Read more"}
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="sf-hero-actions">
          <a className="sf-cta" href={copy.ctaUrl} onClick={(event) => scrollToHash(event, copy.ctaUrl)}>
            {copy.ctaLabel}
          </a>
          {whatsapp ? (
            <a className="sf-btn-secondary sf-btn-whatsapp" href={whatsapp} rel="noopener noreferrer">
              Chat on WhatsApp
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function StoreCloser({ brand }: { brand: StoreBrand }) {
  const copy = brandCopy(brand);
  const whatsapp = whatsappHref(brand.phone, `Hello, I want to order from ${brand.name}`);

  return (
    <section className="sf-closer" aria-labelledby="store-closer-heading">
      <h2 id="store-closer-heading">{DEFAULT_CLOSER_TITLE}</h2>
      <p>{DEFAULT_CLOSER_BODY}</p>
      <div className="sf-closer-actions">
        <a className="sf-closer-cta" href={copy.ctaUrl} onClick={(event) => scrollToHash(event, copy.ctaUrl)}>
          {copy.ctaLabel}
        </a>
        {whatsapp ? (
          <a className="sf-closer-wa" href={whatsapp} rel="noopener noreferrer">
            Chat on WhatsApp
          </a>
        ) : null}
      </div>
    </section>
  );
}
