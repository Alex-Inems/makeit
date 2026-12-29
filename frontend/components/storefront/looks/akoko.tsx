"use client";

import Link from "next/link";
import { formatMoney } from "@/lib/shop/money";
import { brandCopy } from "@/lib/storefront/defaults";
import { listableProducts } from "@/lib/storefront/model";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { LookCard, LookCatalog, LookFaq, LookReviews, overviewOf, photoOf, priceOf, tagValue, type ListingProps } from "./kit";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function AkokoHome({ products, brand }: ListingProps) {
  const href = useStoreHref();
  const copy = brandCopy(brand);
  const items = listableProducts(products);
  const featured = items[0];
  const duration = tagValue(featured, "Session length") || tagValue(featured, "Duration") || "A set session";
  const days = tagValue(featured, "Available days") || "Ask the store for open days";
  const slots = tagValue(featured, "How many slots") || tagValue(featured, "Slots available");

  return (
    <main className="ak-home">
      <section className="ak-hero">
        <div>
          <p className="ak-kicker">Book a time</p>
          <h1>
            {brand.name.trim()}
            <span>holds the hour for you.</span>
          </h1>
          <p>{copy.tagline || "Pick a session, pay, and show up. The rest is arranged."}</p>
          <div className="ak-days" aria-hidden="true">
            {DAYS.map((day, index) => (
              <span key={day} className={index === 2 ? "is-on" : ""}>
                {day}
              </span>
            ))}
          </div>
          <Link href={featured ? href(`/products/${featured.handle}`) : href("/collections/all")} className="ak-cta">
            {featured ? `Book ${featured.title}` : "See sessions"}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="ak-hero-card">
          {photoOf(featured) ? <img src={photoOf(featured)} alt="" /> : <div className="ak-hero-empty" />}
          {featured ? (
            <div>
              <p className="ak-kicker">Next session</p>
              <h2>{featured.title}</h2>
              <p>{overviewOf(featured, "A session you can book today.").slice(0, 160)}</p>
              <ul>
                <li>
                  <span>Length</span>
                  <strong>{duration}</strong>
                </li>
                <li>
                  <span>Days</span>
                  <strong>{days}</strong>
                </li>
                <li>
                  <span>Price</span>
                  <strong>{formatMoney(priceOf(featured), brand.currency)}</strong>
                </li>
                {slots ? (
                  <li>
                    <span>Slots</span>
                    <strong>{slots}</strong>
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <section className="ak-section">
        <p className="ak-kicker">How booking works</p>
        <h2>Three steps. Then you arrive.</h2>
        <ol className="ak-steps">
          <li>
            <strong>01</strong>
            <span>Choose a session</span>
          </li>
          <li>
            <strong>02</strong>
            <span>Pay on Yangaa</span>
          </li>
          <li>
            <strong>03</strong>
            <span>Show up on the day</span>
          </li>
        </ol>
      </section>

      <section className="ak-section">
        <div className="ak-section-head">
          <h2>Open sessions.</h2>
          <Link href={href("/collections/all")}>All sessions</Link>
        </div>
        {items.length ? (
          <div className="ak-grid">
            {items.slice(0, 6).map((product) => (
              <LookCard key={product.handle} product={product} currency={brand.currency} prefix="ak" />
            ))}
          </div>
        ) : (
          <p className="ak-empty">No sessions yet.</p>
        )}
      </section>

      <LookReviews prefix="ak" title="People who already came." empty="Reviews show here after a booked session." />
      <LookFaq
        prefix="ak"
        title="Before you book."
        items={[
          { q: "How do I book?", a: "Choose a session, add it to the cart, and pay. The store confirms the time after checkout." },
          { q: "Can I ask about a day?", a: brand.phone ? `Message ${brand.name.trim()} before you book if you need a specific day.` : `Use the contact page if you need a specific day.` },
          { q: "What if plans change?", a: "Check the refund policy, or message the store before the session." },
        ]}
      />
    </main>
  );
}

export function AkokoCatalog(props: ListingProps) {
  return <LookCatalog {...props} prefix="ak" kicker="Sessions" />;
}
