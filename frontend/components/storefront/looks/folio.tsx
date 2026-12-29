"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { brandCopy } from "@/lib/storefront/defaults";
import { listableProducts } from "@/lib/storefront/model";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { LookCard, LookCatalog, LookFaq, LookReviews, overviewOf, photoOf, priceOf, tagValue, type ListingProps } from "./kit";

export function FolioHome({ products, brand }: ListingProps) {
  const href = useStoreHref();
  const copy = brandCopy(brand);
  const items = listableProducts(products);
  const featured = items[0];
  const rest = items.slice(1, 7);
  const [open, setOpen] = useState(0);
  const format = tagValue(featured, "File type") || tagValue(featured, "Media type") || "Instant file";
  const access = tagValue(featured, "Access") || "Download after payment";
  const overview = overviewOf(featured, copy.tagline);
  const facts = [
    { label: "Format", value: format },
    { label: "Access", value: access },
    { label: "Delivery", value: "No shipping" },
    { label: "Price", value: featured ? formatMoney(priceOf(featured), brand.currency) : "—" },
  ];

  return (
    <main className="fo-home">
      <section className="fo-hero">
        <div className="fo-hero-copy">
          <p className="fo-kicker">The night library</p>
          <h1>
            {brand.name.trim()}
            <span>keeps the good files close.</span>
          </h1>
          <p>{copy.tagline || "Downloads, templates, and files you can use the moment you pay."}</p>
          <Link href={featured ? href(`/products/${featured.handle}`) : href("/collections/all")} className="fo-cta">
            {featured ? `Open ${featured.title}` : "Browse the library"}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="fo-desk">
          {photoOf(featured) ? <img src={photoOf(featured)} alt="" /> : <div className="fo-desk-empty" />}
          {featured ? (
            <aside className="fo-spec">
              <p className="fo-kicker">Overview</p>
              <h2>{featured.title}</h2>
              <p>{overview.slice(0, 180)}</p>
              <ul>
                {facts.map((fact) => (
                  <li key={fact.label}>
                    <span>{fact.label}</span>
                    <strong>{fact.value}</strong>
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </div>
      </section>

      {featured ? (
        <section className="fo-section">
          <p className="fo-kicker">Inside the file</p>
          <div className="fo-section-head">
            <h2>A closer look.</h2>
            <Link href={href(`/products/${featured.handle}`)}>Full overview</Link>
          </div>
          <div className="fo-overview">
            {(featured.tags || []).slice(0, 4).map((tag) => (
              <button key={tag} type="button" className={open === (featured.tags || []).indexOf(tag) ? "is-on" : ""} onClick={() => setOpen((featured.tags || []).indexOf(tag))}>
                {tag}
              </button>
            ))}
            <p>{overview || "The store adds the details of each file here."}</p>
          </div>
        </section>
      ) : null}

      <section className="fo-section">
        <p className="fo-kicker">Library</p>
        <div className="fo-section-head">
          <h2>Take one home.</h2>
          <Link href={href("/collections/all")}>All files</Link>
        </div>
        {rest.length || featured ? (
          <div className="fo-grid">
            {(rest.length ? rest : items).map((product) => (
              <LookCard key={product.handle} product={product} currency={brand.currency} prefix="fo" />
            ))}
          </div>
        ) : (
          <p className="fo-empty">No products yet.</p>
        )}
      </section>

      <LookReviews prefix="fo" title="Notes from buyers." empty="Reviews appear here after someone buys and writes one." />
      <LookFaq
        prefix="fo"
        title="Before you download."
        items={[
          { q: "When do I get the file?", a: "As soon as the order is paid. Yangaa unlocks the download on your receipt." },
          { q: "Is there shipping?", a: "No. Digital products stay online. You get a file, not a parcel." },
          { q: "Can I ask the maker?", a: brand.phone ? `Message ${brand.name.trim()} on WhatsApp, or use the contact page.` : `Use the contact page to reach ${brand.name.trim()}.` },
        ]}
      />
    </main>
  );
}

export function FolioCatalog(props: ListingProps) {
  return <LookCatalog {...props} prefix="fo" kicker="Library" />;
}
