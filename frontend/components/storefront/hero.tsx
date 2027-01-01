"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { storeFetch } from "@/lib/storefront/client";
import type { StoreBrand } from "@/lib/storefront/model";
import { whatsappHref } from "@/lib/storefront/model";
import { brandCopy, scrollToHash } from "@/lib/storefront/defaults";

function PromoBanner({
  brand,
  badge,
  title,
  body,
  titleId,
  closer = false,
}: {
  brand: StoreBrand;
  badge: string;
  title: string;
  body: string;
  titleId: string;
  closer?: boolean;
}) {
  const copy = brandCopy(brand);
  const photo = brand.banner_url.trim();

  return (
    <section
      className={`sf-promo${closer ? " sf-promo-closer" : ""}${photo ? " has-photo" : " has-art"}`}
      aria-labelledby={titleId}
    >
      <div className="sf-promo-media" aria-hidden={photo ? undefined : true}>
        {photo ? (
          <img src={photo} alt="" fetchPriority={closer ? undefined : "high"} loading={closer ? "lazy" : undefined} />
        ) : (
          <div className="sf-promo-art" />
        )}
      </div>
      <div className="sf-promo-panel">
        <div className="sf-promo-body">
          <p className="sf-promo-badge">{badge}</p>
          {closer ? <h2 id={titleId}>{title}</h2> : <h1 id={titleId}>{title}</h1>}
          <p className="sf-promo-tagline">{body}</p>
          {closer ? (
            <CloserSubscribe />
          ) : (
            <a className="sf-promo-claim" href={copy.ctaUrl} onClick={(event) => scrollToHash(event, copy.ctaUrl)}>
              {copy.ctaLabel}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function ClassicHero({ brand }: { brand: StoreBrand }) {
  const [expanded, setExpanded] = useState(false);
  const copy = brandCopy(brand);
  const long = copy.description.length > 180;
  const photo = brand.banner_url.trim();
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
        {brand.show_bio !== false && brand.description.trim() ? (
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
          {brand.show_whatsapp_button !== false && whatsapp ? (
            <a className="sf-btn-secondary sf-btn-whatsapp" href={whatsapp} rel="noopener noreferrer">
              Chat on WhatsApp
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function StoreHero({ brand }: { brand: StoreBrand }) {
  const tuntun = (brand.store_look || "tuntun") === "tuntun";
  if (brand.hero_style === "promo" && !tuntun) {
    const copy = brandCopy(brand);
    const badge = brand.city ? `From ${brand.city}` : "Limited time!";
    return (
      <PromoBanner
        brand={brand}
        badge={badge}
        title={brand.name}
        body={copy.tagline}
        titleId="store-hero-heading"
      />
    );
  }
  return <ClassicHero brand={brand} />;
}

function CloserSubscribe() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">("idle");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("saving");
    const res = await storeFetch(
      "/api/shop/newsletter",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) },
      pathname,
    );
    setStatus(res.ok ? "ok" : "error");
  }

  if (status === "ok") return <p className="sf-promo-done">You’re subscribed.</p>;

  return (
    <form className="sf-promo-subscribe" onSubmit={(event) => void onSubmit(event)}>
      <label className="sf-sr" htmlFor="store-closer-email">
        Email
      </label>
      <input
        id="store-closer-email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Email"
      />
      <button type="submit" className="sf-promo-claim" disabled={status === "saving"}>
        {status === "saving" ? "Subscribing…" : "Subscribe"}
      </button>
      {status === "error" ? <p className="sf-promo-error">Could not subscribe. Try again.</p> : null}
    </form>
  );
}

export function StoreCloser({ brand }: { brand: StoreBrand }) {
  return (
    <PromoBanner
      brand={brand}
      badge="Updates?"
      title="Stay in the Loop"
      body="Get exclusive deals and updates."
      titleId="store-closer-heading"
      closer
    />
  );
}
