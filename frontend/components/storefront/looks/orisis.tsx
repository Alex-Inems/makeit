"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { storeFetch } from "@/lib/storefront/client";
import { formatMoney } from "@/lib/shop/money";
import { listableProducts, primaryVariant, sortedMedia, stripHtml, type StoreBrand, type StoreProduct } from "@/lib/storefront/model";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { offerCta, offerNote, productTypeChip } from "@/lib/storefront/product-type";
import { ProductReviews } from "../reviews";
import { LookCatalog, overviewOf, photoOf, type JournalArticle, type ListingProps } from "./kit";

type Props = ListingProps & { articles?: JournalArticle[] };

function text(value?: string | null) {
  return String(value || "").trim();
}

function logoMark(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0].charAt(0)}${words[1].charAt(0)}`.toLocaleUpperCase();
  return words[0] || "Shop";
}

function leadCopy(copy: string) {
  const clean = copy.trim();
  const cut = clean.indexOf(". ");
  const head = cut > 12 && cut < 90 ? clean.slice(0, cut + 1) : clean.split(/\s+/).slice(0, 8).join(" ");
  const rest = clean.slice(head.length).trim();
  return { head, rest };
}

function postedOn(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function JoinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.7 5.23" />
      <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M14 11a5 5 0 0 0-7.07 0L4.81 13.12a5 5 0 0 0 7.07 7.07l1.41-1.41" />
    </svg>
  );
}

function socialsOf(brand: StoreBrand) {
  return [
    ["Instagram", brand.ukema_instagram, "ig"],
    ["X", brand.ukema_x, "x"],
    ["YouTube", brand.ukema_youtube, "yt"],
    ["TikTok", brand.ukema_tiktok, "tt"],
    ["LinkedIn", brand.ukema_linkedin, "in"],
  ].filter((item): item is [string, string, string] => Boolean(item[1]));
}

function SocialIcon({ kind }: { kind: string }) {
  if (kind === "ig") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "yt") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="6.5" width="18" height="11" rx="3" fill="currentColor" />
        <path d="M11 10.2v3.6l3.2-1.8z" fill="#000" />
      </svg>
    );
  }
  if (kind === "tt") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M14 4h2.1a4.6 4.6 0 0 0 3.4 3.2v2.2a6.6 6.6 0 0 1-3.4-1v6.3a5.4 5.4 0 1 1-5.4-5.4c.2 0 .5 0 .7.1v2.3a3.1 3.1 0 1 0 2.2 3V4z" />
      </svg>
    );
  }
  if (kind === "in") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" fill="currentColor" />
        <path d="M8 10.5V16M8 8h.01M11.5 16v-3.2a1.6 1.6 0 0 1 3.2 0V16" fill="none" stroke="#000" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M19.6 7.3c.5-.3.8-.8.9-1.4-.5.3-1 .5-1.6.6A2.7 2.7 0 0 0 12 8.8c0 .2 0 .4.1.6-2.2-.1-4.2-1.2-5.5-2.8-.2.4-.3.8-.3 1.3 0 .9.5 1.8 1.2 2.2-.4 0-.8-.1-1.2-.3v.1c0 1.3.9 2.4 2.1 2.6-.2.1-.5.1-.7.1-.2 0-.3 0-.5-.1.3 1.1 1.3 1.8 2.5 1.9A5.5 5.5 0 0 1 5 16.6a7.7 7.7 0 0 0 4.2 1.2c5 0 7.8-4.2 7.8-7.8v-.4c.5-.4.9-.8 1.3-1.3-.5.2-1 .4-1.5.4.5-.3.9-.8 1.1-1.4z" />
    </svg>
  );
}

export function Socials({ brand, label }: { brand: StoreBrand; label: string }) {
  const links = socialsOf(brand);
  if (!links.length) return null;
  return (
    <ul className="or-socials">
      {links.map(([name, url, kind]) => (
        <li key={`${label}-${name}`}>
          <a href={url} target="_blank" rel="noreferrer" aria-label={name}>
            <SocialIcon kind={kind} />
          </a>
        </li>
      ))}
    </ul>
  );
}

function CornerLogo({ name, logoUrl, logoMode }: { name: string; logoUrl?: string | null; logoMode?: string }) {
  const image = logoMode === "image" ? text(logoUrl) : "";
  if (image) return <img src={image} alt="" />;
  return logoMark(name);
}

export function OrisisBar({
  name,
  logoUrl,
  logoMode,
  links,
}: {
  name: string;
  logoUrl?: string | null;
  logoMode?: string;
  links?: Array<[string, string]>;
}) {
  const href = useStoreHref();
  const [open, setOpen] = useState(false);
  const mark = <CornerLogo name={name} logoUrl={logoUrl} logoMode={logoMode} />;
  const items = links || [
    ["Work", href("/#work")],
    ["The blog", href("/blogs/news")],
    ["About", href("/#about")],
    ["Updates", href("/#letters")],
    ["Contact", href("/policies/contact-information")],
  ];
  return (
    <div className="or-top">
      <Link href={href("/")} className="or-logo" aria-label={`${name} home`}>
        {mark}
      </Link>
      <button type="button" className="or-menu" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <span />
        <span />
        <span />
      </button>
      {open ? (
        <div className="or-nav">
          <div className="or-top">
            <Link href={href("/")} className="or-logo" aria-label={`${name} home`} onClick={() => setOpen(false)}>
              {mark}
            </Link>
            <button type="button" className="or-close" aria-label="Close menu" onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <nav aria-label="Primary">
            {items.map(([label, url]) => (
              <Link key={label} href={url} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </div>
  );
}

export function Letters() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">("idle");

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("saving");
    const res = await storeFetch(
      "/api/shop/newsletter",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) },
      pathname,
    );
    if (!res.ok) {
      setStatus("error");
      return;
    }
    setStatus("ok");
    setOpen(false);
  }

  if (status === "ok") {
    return (
      <div className="or-letters">
        <span className="or-join">
          <JoinIcon />
          You’re on the list.
        </span>
      </div>
    );
  }

  return (
    <>
      <div className="or-letters">
        <button type="button" className="or-join" onClick={() => { setStatus("idle"); setOpen(true); }}>
          <JoinIcon />
          Receive updates from us
        </button>
      </div>
      {open ? (
        <div className="or-updates-back" onClick={() => setOpen(false)}>
          <form
            className="or-updates"
            role="dialog"
            aria-modal="true"
            aria-labelledby="or-updates-title"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => void onSubmit(event)}
          >
            <button type="button" className="or-updates-close" aria-label="Close" onClick={() => setOpen(false)}>
              ×
            </button>
            <h2 id="or-updates-title">Receive updates from us</h2>
            <p className="or-updates-copy">A short note when there is something new. We email you once you join.</p>
            <input
              type="email"
              required
              autoFocus
              autoComplete="email"
              inputMode="email"
              enterKeyHint="send"
              value={email}
              placeholder="Email address"
              aria-label="Email address"
              aria-describedby="or-updates-hint"
              onChange={(event) => setEmail(event.target.value)}
            />
            <p id="or-updates-hint" className="or-updates-hint">Press Enter to send. On a phone, tap Join the list.</p>
            <button type="submit" className="or-updates-go" disabled={status === "saving"}>
              <JoinIcon />
              {status === "saving" ? "Sending…" : "Join the list"}
            </button>
            {status === "error" ? <p className="or-updates-error">Could not subscribe. Try again.</p> : null}
          </form>
        </div>
      ) : null}
    </>
  );
}

export function OrisisFooter({ name, brand }: { name: string; brand: StoreBrand }) {
  const line = text(brand.orisis_about_line);
  return (
    <footer className="or-foot" id="letters">
      {line ? <p className="or-foot-line">{line}</p> : null}
      <Socials brand={brand} label="footer" />
      {brand.orisis_show_updates !== false ? (
        <>
          <h2>{text(brand.ukema_news_heading) || "Notes worth your time"}</h2>
          <p className="or-deck">{text(brand.ukema_news_body) || "A short note when there is something new."}</p>
          <Letters />
        </>
      ) : null}
      <p className="or-copy">© {name.trim()}. All rights reserved.</p>
      {brand.hide_yangaa_branding ? null : (
        <p className="or-made">
          <a href="https://www.yangaa.store">Made with Yangaa</a>
        </p>
      )}
    </footer>
  );
}

export function OrisisHome({ products, brand, articles = [] }: Props) {
  const href = useStoreHref();
  const items = listableProducts(products);
  const posts = articles;
  const [shown, setShown] = useState(6);
  const headline = text(brand.tagline) || "Writing, ideas, and the work.";
  const deck = text(brand.description) || `Shop ${brand.name.trim()}. Pay on delivery or online.`;
  const workDeck = text(brand.orisis_work_deck) || `Tools, files, and courses from ${brand.name.trim()}.`;
  const blogDeck = text(brand.orisis_blog_deck) || "Longer notes from the journal.";
  const aboutLines = text(brand.orisis_about).split(/\n+/).filter(Boolean);
  const aboutLine = text(brand.orisis_about_line) || "A shop with a point of view.";
  const story = aboutLines;
  const portrait = text(brand.brand_image_url) || text(brand.banner_url) || text(brand.logo_url);
  const displayName = brand.name.trim();

  return (
    <main className="or-home">
      <section className="or-hero">
        <p className="or-eye">{brand.name.trim()}</p>
        <h1>{headline}</h1>
        <p className="or-deck">{deck}</p>
        {brand.orisis_show_updates !== false ? <Letters /> : null}
      </section>

      {brand.orisis_show_work !== false && items.length ? (
        <section className="or-block" id="work">
          <p className="or-eye">Resources</p>
          <h2>The work</h2>
          <p className="or-deck">{workDeck}</p>
          <div className="or-resources">
            {items.map((product) => {
              const blurb = leadCopy(overviewOf(product, "Open the page for the full overview."));
              return (
                <article key={product.handle}>
                  <Link href={href(`/products/${product.handle}`)}>
                    {photoOf(product) ? <img src={photoOf(product)} alt="" /> : <div className="or-fallback" />}
                  </Link>
                  <h3>{product.title}</h3>
                  <p>
                    {blurb.rest ? (
                      <>
                        <b>{blurb.head}</b> {blurb.rest}
                      </>
                    ) : (
                      blurb.head
                    )}
                  </p>
                  <Link className="or-join" href={href(`/products/${product.handle}`)}>
                    <JoinIcon />
                    {offerCta(product)}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {brand.orisis_show_blog !== false && posts.length ? (
        <section className="or-block" id="journal">
          <p className="or-eye">The blog</p>
          <h2>Explore your curiosity</h2>
          <p className="or-deck">{blogDeck}</p>
          <div className="or-posts">
            {posts.slice(0, shown).map((article) => (
              <article key={article.handle}>
                {article.image_src ? (
                  <Link href={href(`/blogs/news/${article.handle}`)}>
                    <img src={article.image_src} alt="" />
                  </Link>
                ) : null}
                <h3>
                  <Link href={href(`/blogs/news/${article.handle}`)}>{article.title}</Link>
                </h3>
                <p>{postExcerpt(article.summary_html, article.body_html)}</p>
                <Link className="or-read" href={href(`/blogs/news/${article.handle}`)}>
                  Read Full Post
                </Link>
                <p className="or-byline">
                  <span>{brand.name.trim()}</span>
                  {postedOn(article.published_at) ? <span>{postedOn(article.published_at)}</span> : null}
                </p>
              </article>
            ))}
          </div>
          {shown < posts.length ? (
            <button type="button" className="or-pill or-more" onClick={() => setShown((count) => count + 6)}>
              Load more
            </button>
          ) : null}
        </section>
      ) : null}

      {brand.show_bio !== false ? (
        <section className="or-block or-about" id="about">
          <p className="or-eye">About me</p>
          <h2>Who is {displayName}?</h2>
          <p className="or-who">{aboutLine}</p>
          {portrait ? <img className="or-portrait" src={portrait} alt="" /> : null}
          <Socials brand={brand} label="about" />
          <div className="or-story">
            <h3>Hey, I&apos;m {displayName}.</h3>
            {(story.length ? story : aboutLines).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

export function OrisisProduct({ product, brand }: { product: StoreProduct; brand: StoreBrand }) {
  const router = useRouter();
  const pathname = usePathname();
  const href = useStoreHref();
  const variant = primaryVariant(product);
  const [adding, setAdding] = useState(false);
  const media = sortedMedia(product)[0];
  const plain = stripHtml(product.body_html || "");
  const parts = plain
    .split(/(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter((line) => line && line.toLowerCase() !== product.title.trim().toLowerCase());
  const headline = parts[0] || product.title;
  const deck = parts.length > 1 ? parts.slice(1, 3).join(" ") : "";
  const contents = parts.length > 1 ? parts : [];
  const details = detailParagraphs(product.body_html);
  const kind = productTypeChip(product);
  const options = (product.product_options ?? [])
    .map((option) => {
      const values = (option.product_option_values ?? []).map((item) => item.value).filter(Boolean);
      return values.length ? `${option.name}: ${values.join(", ")}` : "";
    })
    .filter(Boolean);

  async function addToCart() {
    if (!variant?.id || adding) return;
    setAdding(true);
    await storeFetch(
      "/api/shop/cart",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: variant.id, quantity: 1 }),
      },
      pathname,
    );
    setAdding(false);
    router.push(href("/cart"));
  }

  return (
    <main className="or-home or-product">
      <section className="or-product-hero">
        <p className="or-eye">{headline === product.title ? "The work" : product.title}</p>
        <h1>{headline}</h1>
        {deck ? <p className="or-deck">{deck}</p> : null}
        {media?.src ? <img src={media.src} alt={media.alt || product.title} /> : null}
        <p className="or-price">{formatMoney(variant?.price ?? 0, brand.currency)}</p>
        <p className="or-deck">{offerNote(product)}</p>
        <button type="button" className="or-join" disabled={!variant || adding} onClick={() => void addToCart()}>
          <JoinIcon />
          {adding ? "Opening…" : variant ? offerCta(product) : "Unavailable"}
        </button>
      </section>
      {details.length || options.length || product.digital_filename ? (
        <section className="or-block or-toc or-details">
          <h2>Details</h2>
          {kind ? <p>{kind}</p> : null}
          {options.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {product.digital_filename ? <p>Includes {product.digital_filename}</p> : null}
          {details.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </section>
      ) : contents.length ? (
        <section className="or-block or-toc">
          <h2>Table of contents</h2>
          <ol>
            {contents.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </section>
      ) : null}
      {product.id ? <ProductReviews productId={product.id} /> : null}
    </main>
  );
}

function postExcerpt(summary?: string | null, body?: string | null) {
  const raw = stripHtml(summary || body || "").replace(/\s+/g, " ").trim();
  return raw.length > 180 ? `${raw.slice(0, 177).trim()}…` : raw;
}

function detailParagraphs(html?: string | null) {
  return String(html || "")
    .split(/<\/p>|<br\s*\/?>|\n+/i)
    .map((chunk) => stripHtml(chunk).trim())
    .filter((line) => line.length > 1);
}

export function OrisisCatalog(props: ListingProps) {
  return <LookCatalog {...props} prefix="or" kicker="The work" />;
}
