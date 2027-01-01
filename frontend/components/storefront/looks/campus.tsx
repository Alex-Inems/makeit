"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { MakeitMark } from "@/components/admin/icons";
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
  const syllabus = overviewOf(featured)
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
          <p>{copy.tagline || brand.description || "Courses you can start tonight and finish at your own pace."}</p>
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
      <CampusFaq name={brand.name.trim()} featured={featured?.title} lessons={lessons} phone={brand.phone} />
      <CampusProfile brand={brand} tagline={copy.tagline} />
    </main>
  );
}

function CampusFaq({
  name,
  featured,
  lessons,
  phone,
}: {
  name: string;
  featured?: string;
  lessons: string;
  phone?: string | null;
}) {
  const [open, setOpen] = useState(0);
  const items = [
    {
      q: "When does the course open?",
      a: "As soon as payment is confirmed. The receipt is your key, and the lessons are waiting there. There is no delivery window and nothing to unpack.",
    },
    {
      q: "How many lessons?",
      a: featured ? `${featured} is listed as ${lessons}. Every course page says how long it is before you enroll.` : "Each course page says how many lessons it holds before you enroll.",
    },
    {
      q: "Can I ask a question?",
      a: phone
        ? `Yes. Message ${name} if a lesson is unclear or you want help choosing a course. A short question is better than staying stuck.`
        : `Yes. The contact page reaches ${name}. A short question is better than staying stuck on one step.`,
    },
    {
      q: "What do I need before the first lesson?",
      a: "A quiet hour and whatever the course page names. You do not need to be advanced. Start at lesson one and leave the rest until you are ready.",
    },
    {
      q: "Can I rewatch a lesson?",
      a: "Yes. The lessons stay with you after you enroll, so you can pause, rewind, and come back on a later day without asking again.",
    },
  ];

  return (
    <section className="cp-faq">
      <div className="cp-faq-intro">
        <p className="cp-kicker">Questions</p>
        <h2>Before you enroll.</h2>
        <p>Five things people ask before they pay. Open any of them.</p>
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

function CampusProfile({ brand, tagline }: { brand: StoreBrand; tagline: string }) {
  const name = brand.name.trim();
  const image = brand.banner_url || brand.logo_url || "";
  const lead = brand.description || tagline || `${name} keeps each lesson small enough to finish.`;
  const paragraphs = [
    lead,
    `${name} teaches one idea at a time. You watch when you can, pause when a step needs another look, and come back later without losing your place. A busy week does not cancel the course. The lessons stay open after you enroll, so the work waits for you instead of the other way around.`,
    `The notes are written in plain language. Each lesson says what to try, what to leave alone, and how you will know that you understood it. Nothing is dressed up to sound harder than it is. If a line is unclear, ask. ${name} would rather answer a short question than leave you guessing through the next video.`,
    `You do not need to arrive advanced. Bring the quiet hour the course asks for, and the tools named on the course page. Start with the first lesson, finish it, and let the next one wait until you are ready to give it the same attention.`,
  ];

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
