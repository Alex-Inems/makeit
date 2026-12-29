"use client";

import Link from "next/link";
import { formatMoney } from "@/lib/shop/money";
import { brandCopy } from "@/lib/storefront/defaults";
import { listableProducts } from "@/lib/storefront/model";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { LookCard, LookCatalog, LookFaq, LookReviews, overviewOf, photoOf, priceOf, tagValue, type ListingProps } from "./kit";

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

      {brand.description || copy.tagline ? (
        <section className="cp-tutor">
          <p className="cp-kicker">From the teacher</p>
          <h2>{brand.name.trim()}</h2>
          <p>{brand.description || copy.tagline}</p>
        </section>
      ) : null}

      <LookReviews prefix="cp" title="From the classroom." empty="Learner reviews land here after someone finishes a course." />
      <LookFaq
        prefix="cp"
        title="Before you enroll."
        items={[
          { q: "When does the course open?", a: "After payment. You get access from the receipt, with no shipping wait." },
          { q: "How many lessons?", a: featured ? `${featured.title}: ${lessons}.` : "Each course lists its lesson count on the course page." },
          { q: "Can I ask a question?", a: brand.phone ? `Message ${brand.name.trim()} if you want help choosing a course.` : `Use the contact page to reach ${brand.name.trim()}.` },
        ]}
      />
    </main>
  );
}

export function CampusCatalog(props: ListingProps) {
  return <LookCatalog {...props} prefix="cp" kicker="Courses" />;
}
