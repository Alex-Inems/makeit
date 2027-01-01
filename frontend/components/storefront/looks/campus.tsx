"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { MakeitMark } from "@/components/admin/icons";
import { CAMPUS_FAQ, campusParagraphs, defaultCampusBio } from "@/lib/storefront/campus-copy";
import { brandCopy } from "@/lib/storefront/defaults";
import { listableProducts, type StoreBrand } from "@/lib/storefront/model";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { LookCard, LookCatalog, LookReviews, overviewOf, photoOf, priceOf, tagValue, type ListingProps } from "./kit";

export function CampusHome({ products, brand }: ListingProps) {
  const href = useStoreHref();
  const copy = brandCopy(brand);
  const items = listableProducts(products);
  const featured = items[0];
  const lessons = tagValue(featured, "Number of lessons") || "Self-paced lessons";
  const access = tagValue(featured, "Access") || "Watch after you enroll";
  const lead = brand.campus_lead?.trim() || copy.tagline || brand.description || "Courses you can start tonight and finish at your own pace.";
  const savedSyllabus = (brand.campus_syllabus || []).map((line) => line.trim()).filter(Boolean);
  const syllabus = savedSyllabus.length
    ? savedSyllabus
    : overviewOf(featured)
        .split(/[.!?]/)
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 4);

  return (
    <main className="cp-home">
      <section className="cp-hero">
        <div className="cp-hero-copy">
          <p className="cp-kicker">A small school</p>
          <h1>
            Learn with
            <span>{brand.name.trim()}.</span>
          </h1>
          <p>{lead}</p>
          <Link href={featured ? href(`/products/${featured.handle}`) : href("/collections/all")} className="cp-cta">
            {featured ? `Enroll in ${featured.title}` : "See the courses"}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="cp-board">
          {photoOf(featured) ? <img src={photoOf(featured)} alt="" /> : <div className="cp-board-empty" />}
          {featured ? (
            <div>
              <p className="cp-kicker">Now enrolling</p>
              <h2>{featured.title}</h2>
              <p>{formatMoney(priceOf(featured), brand.currency)}</p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="cp-section">
        <p className="cp-kicker">Syllabus</p>
        <div className="cp-section-head">
          <h2>{featured ? featured.title : "What you will cover."}</h2>
          {featured ? <Link href={href(`/products/${featured.handle}`)}>Course page</Link> : null}
        </div>
        <ol className="cp-syllabus">
          {(syllabus.length ? syllabus : ["An introduction", "The core lessons", "Practice", "A way to keep going"]).map((line, index) => (
            <li key={line}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{line}</strong>
            </li>
          ))}
        </ol>
        <p className="cp-note">
          {lessons} · {access}
        </p>
      </section>

      <section className="cp-section">
        <div className="cp-section-head">
          <h2>The courses.</h2>
          <Link href={href("/collections/all")}>All courses</Link>
        </div>
        {items.length ? (
          <div className="cp-grid">
            {items.slice(0, 6).map((product) => (
              <LookCard key={product.handle} product={product} currency={brand.currency} prefix="cp" />
            ))}
          </div>
        ) : (
          <p className="cp-empty">No courses yet.</p>
        )}
      </section>

      <LookReviews prefix="cp" title="From the classroom." empty="Learner reviews land here after someone finishes a course." />
      <CampusFaq items={brand.campus_faq?.length ? brand.campus_faq : CAMPUS_FAQ} />
      <CampusProfile brand={brand} lead={lead} />
    </main>
  );
}

function CampusFaq({ items }: { items: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState(0);

  return (
    <section className="cp-faq">
      <div className="cp-faq-intro">
        <p className="cp-kicker">Questions</p>
        <h2>Before you enroll.</h2>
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

function CampusProfile({ brand, lead }: { brand: StoreBrand; lead: string }) {
  const name = brand.name.trim();
  const image = brand.banner_url || brand.logo_url || "";
  const paragraphs = campusParagraphs(brand.campus_bio?.trim() || defaultCampusBio(name, lead));

  return (
    <section className="cp-profile">
      <div className="cp-profile-photo">{image ? <img src={image} alt="" /> : <div className="cp-board-empty" />}</div>
      <div className="cp-profile-copy">
        <p className="cp-kicker">From the teacher</p>
        <h2>{name}</h2>
        {paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 24)}>{paragraph}</p>
        ))}
      </div>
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
          <nav aria-label="Courses">
            <strong>Courses</strong>
            <Link href={href("/collections/all")}>All courses</Link>
            <Link href={href("/search")}>Search</Link>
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
  return <LookCatalog {...props} prefix="cp" kicker="Courses" />;
}
