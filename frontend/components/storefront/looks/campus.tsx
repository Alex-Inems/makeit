"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { MakeitMark } from "@/components/admin/icons";
import { CAMPUS_FAQ, campusParagraphs, campusVoice, campusWords, defaultCampusBio } from "@/lib/storefront/campus-copy";
import { brandCopy } from "@/lib/storefront/defaults";
import { listableProducts, stripHtml, type StoreBrand } from "@/lib/storefront/model";
import { offerKind } from "@/lib/storefront/product-type";
import { descriptionLines, productOutline } from "@/lib/storefront/outline";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { LookCard, LookCatalog, LookReviews, photoOf, priceOf, tagValue, type ListingProps } from "./kit";
import { Letters, Socials } from "./orisis";

export function CampusHome({ products, brand }: ListingProps) {
  const href = useStoreHref();
  const copy = brandCopy(brand);
  const items = listableProducts(products);
  const featured = items[0];
  const lessons = tagValue(featured, "Number of lessons") || "";
  const access = tagValue(featured, "Access") || "";
  const lead = brand.campus_lead?.trim() || copy.tagline || brand.description || "Start when you are ready and come back whenever you need.";
  const voice = campusVoice(items.map((product) => offerKind(product)));
  const words = campusWords(voice);
  const featuredVoice = campusWords(featured ? campusVoice([offerKind(featured)]) : voice);
  const syllabus = featured ? productOutline(featured) : [];
  const timeline = syllabus.length ? syllabus : descriptionLines(stripHtml(featured?.body_html));

  return (
    <main className="cp-home">
      <section className="cp-hero">
        <div className="cp-hero-copy">
          <p className="cp-kicker">{words.kicker}</p>
          <h1>
            {words.titleLead}
            <span>{brand.name.trim()}.</span>
          </h1>
          <p>{lead}</p>
          <Link href={featured ? href(`/products/${featured.handle}`) : href("/collections/all")} className="cp-cta">
            {featured ? words.cta(featured.title) : words.emptyCta}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="cp-board">
          {photoOf(featured) ? <img src={photoOf(featured)} alt="" /> : <div className="cp-board-empty" />}
          {featured ? (
            <div>
              <p className="cp-kicker">{featuredVoice.board}</p>
              <h2>{featured.title}</h2>
              <p>{formatMoney(priceOf(featured), brand.currency)}</p>
            </div>
          ) : null}
        </div>
      </section>

      {timeline.length ? (
      <section className="cp-section">
        <p className="cp-kicker">{featuredVoice.timeline}</p>
        <div className="cp-section-head">
          <h2>{featured ? featured.title : featuredVoice.timeline}</h2>
          {featured ? <Link href={href(`/products/${featured.handle}`)}>Open</Link> : null}
        </div>
        <ol className="cp-syllabus">
          {timeline.map((line, index) => (
            <li key={`${line}-${index}`}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{line}</strong>
            </li>
          ))}
        </ol>
        <p className="cp-note">{[featuredVoice.note, lessons, access].filter(Boolean).join(" · ")}</p>
      </section>
      ) : null}

      <section className="cp-section">
        <div className="cp-section-head">
          <h2>{words.grid}</h2>
          <Link href={href("/collections/all")}>{words.all}</Link>
        </div>
        {items.length ? (
          <div className="cp-grid">
            {items.slice(0, 6).map((product) => (
              <LookCard key={product.handle} product={product} currency={brand.currency} prefix="cp" detail />
            ))}
          </div>
        ) : (
          <p className="cp-empty">{words.empty}</p>
        )}
      </section>

      <LookReviews prefix="cp" title={words.reviews} empty={words.reviewsEmpty} />
      <CampusFaq title={words.faq} items={brand.campus_faq?.length ? brand.campus_faq : CAMPUS_FAQ} />
      <CampusProfile brand={brand} lead={lead} kicker={words.profile} />
      <CampusUpdates />
    </main>
  );
}

function CampusFaq({ title, items }: { title: string; items: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState(0);

  return (
    <section className="cp-faq">
      <div className="cp-faq-intro">
        <p className="cp-kicker">Questions</p>
        <h2>{title}</h2>
        <p>Open a question to read the answer.</p>
      </div>
      <div className="cp-faq-list">
        {items.map((item, index) => {
          const on = open === index;
          return (
            <article key={item.q} className={`cp-faq-item${on ? " is-on" : ""}`}>
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : index)}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{item.q}</strong>
                <em aria-hidden="true">{on ? "–" : "+"}</em>
              </button>
              {on ? <p>{item.a}</p> : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function CampusProfile({ brand, lead, kicker }: { brand: StoreBrand; lead: string; kicker: string }) {
  const name = brand.name.trim();
  const image = brand.banner_url || brand.logo_url || "";
  const paragraphs = campusParagraphs(brand.campus_bio?.trim() || defaultCampusBio(name, lead));

  return (
    <section className="cp-profile">
      <div className="cp-profile-photo">{image ? <img src={image} alt="" /> : <div className="cp-board-empty" />}</div>
      <div className="cp-profile-copy">
        <p className="cp-kicker">{kicker}</p>
        <h2>{name}</h2>
        {paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 24)}>{paragraph}</p>
        ))}
        <Socials brand={brand} label="bio" />
      </div>
    </section>
  );
}

function CampusUpdates() {
  return (
    <section className="cp-updates">
      <Letters />
    </section>
  );
}

export function CampusFooter({
  name,
  tagline,
  pay,
  showYangaa,
  yangaaHome,
}: {
  name: string;
  tagline: string;
  pay: string;
  showYangaa: boolean;
  yangaaHome: string;
}) {
  const href = useStoreHref();
  const shop = name.trim();
  return (
    <footer className="cp-foot">
      <div className="cp-foot-inner">
        <div className="cp-foot-brand">
          <Link href={href("/")} className="cp-foot-name">
            {shop}
          </Link>
          {tagline ? <p>{tagline}</p> : null}
        </div>
        <div className="cp-foot-menus">
          <nav aria-label="Catalog">
            <strong>Catalog</strong>
            <Link href={href("/collections/all")}>Catalog</Link>
            <Link href={href("/cart")}>Cart</Link>
          </nav>
          <nav aria-label="Help">
            <strong>Help</strong>
            <Link href={href("/policies/contact-information")}>Contact</Link>
            <Link href={href("/account/login?next=/account")}>Account</Link>
            <Link href={href("/policies/refund-policy")}>Returns</Link>
          </nav>
          <nav aria-label="Policies">
            <strong>Policies</strong>
            <Link href={href("/policies/privacy-policy")}>Privacy</Link>
            <Link href={href("/policies/terms-of-service")}>Terms</Link>
            <Link href={href("/policies/cookie-policy")}>Cookies</Link>
            <Link href={href("/policies/legal-notice")}>Legal</Link>
          </nav>
        </div>
        <div className="cp-foot-base">
          <p>
            © {new Date().getFullYear()} {shop}
          </p>
          {pay ? <p>{pay}</p> : null}
          {showYangaa ? (
            <a className="sf-footer-yangaa" href={yangaaHome}>
              <MakeitMark />
              Made with Yangaa
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
}

export function CampusCatalog(props: ListingProps) {
  return <LookCatalog {...props} prefix="cp" kicker="Catalog" detail />;
}
