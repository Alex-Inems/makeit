"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch } from "@/lib/storefront/client";
import { brandCopy } from "@/lib/storefront/defaults";
import { listableProducts, stripHtml, type StoreBrand } from "@/lib/storefront/model";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { LookCatalog, photoOf, priceOf, type ListingProps } from "./kit";

export type UkemaArticle = {
  handle: string;
  title: string;
  summary_html?: string | null;
  published_at?: string | null;
};

type Props = ListingProps & { articles?: UkemaArticle[] };

const BLOBS = ["#fd976d", "#5dcdf1", "#fdd46b", "#b7e4c7", "#1b1624"];

function text(value?: string | null) {
  return String(value || "").trim();
}

function when(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function pressNames(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitGreeting(value: string) {
  const parts = value.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { lead: value, mark: "" };
  return { lead: parts.slice(0, -1).join(" "), mark: parts[parts.length - 1] };
}

export function UkemaBar({ name, pill }: { name: string; pill: string }) {
  const href = useStoreHref();
  const [open, setOpen] = useState(false);
  return (
    <div className="uk-top">
      <div className="uk-top-inner">
        <Link href={href("/")} className="uk-wordmark" aria-label={`${name} home`}>
          <span>{name.trim()}</span>
          <svg viewBox="0 0 120 16" aria-hidden="true">
            <path d="M4 10c18-8 34-8 52 0 16 7 32 7 58-2" />
          </svg>
        </Link>
        <a className="uk-pill" href="#uk-news">
          {pill || "Join the newsletter"}
        </a>
        <button type="button" className="uk-menu" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          <span />
          <span />
          <span />
        </button>
      </div>
      {open ? (
        <nav className="uk-drawer" aria-label="Primary">
          <Link href={href("/")} onClick={() => setOpen(false)}>Home</Link>
          <Link href={href("/collections/all")} onClick={() => setOpen(false)}>Shop</Link>
          <Link href={href("/blogs/news")} onClick={() => setOpen(false)}>Writing</Link>
          <Link href={href("/#about")} onClick={() => setOpen(false)}>About</Link>
          <Link href={href("/policies/contact-information")} onClick={() => setOpen(false)}>Contact</Link>
          <Link href={href("/cart")} onClick={() => setOpen(false)}>Cart</Link>
        </nav>
      ) : null}
    </div>
  );
}

export function UkemaFooter({ name, brand }: { name: string; brand: StoreBrand }) {
  const href = useStoreHref();
  const links = [
    ["YouTube", brand.ukema_youtube],
    ["Instagram", brand.ukema_instagram],
    ["LinkedIn", brand.ukema_linkedin],
    ["TikTok", brand.ukema_tiktok],
    ["X", brand.ukema_x],
  ].filter((item): item is [string, string] => Boolean(item[1]));
  return (
    <footer className="uk-foot">
      <div className="uk-foot-brand">
        <Link href={href("/")} className="uk-wordmark">
          <span>{name.trim()}</span>
        </Link>
        {links.length ? (
          <ul>
            {links.map(([label, url]) => (
              <li key={label}>
                <a href={url} target="_blank" rel="noreferrer">{label}</a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="uk-foot-cols">
        <nav aria-label="More">
          <strong>More</strong>
          <Link href={href("/#about")}>About</Link>
          <Link href={href("/policies/contact-information")}>Contact</Link>
          <Link href="#uk-news">Newsletter</Link>
        </nav>
        <nav aria-label="Free content">
          <strong>Free content</strong>
          <Link href={href("/blogs/news")}>Writing</Link>
          <Link href={href("/collections/all")}>Shop</Link>
          <Link href={href("/search")}>Search</Link>
        </nav>
        <nav aria-label="Policies">
          <strong>Policies</strong>
          <Link href={href("/policies/privacy-policy")}>Privacy</Link>
          <Link href={href("/policies/cookie-policy")}>Cookies</Link>
          <Link href={href("/policies/terms-of-service")}>Terms</Link>
        </nav>
      </div>
      <p className="uk-copy">© {name.trim()} {new Date().getFullYear()}. All rights reserved.</p>
    </footer>
  );
}

function Subscribe({ note }: { note: string }) {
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

  if (status === "ok") return <p className="uk-joined">You’re on the list.</p>;

  return (
    <form className="uk-sub" onSubmit={(event) => void onSubmit(event)}>
      <label className="uk-sr" htmlFor="uk-email">Email address</label>
      <input id="uk-email" type="email" required value={email} placeholder="Your email" onChange={(event) => setEmail(event.target.value)} />
      <button type="submit" disabled={status === "saving"}>{status === "saving" ? "Sending…" : "Subscribe"}</button>
      <p>{note} <Link href="/policies/privacy-policy">privacy policy</Link>.</p>
      {status === "error" ? <p>Could not subscribe. Try again.</p> : null}
    </form>
  );
}

export function UkemaHome({ products, collections, brand, articles = [] }: Props) {
  const href = useStoreHref();
  const copy = brandCopy(brand);
  const items = listableProducts(products);
  const offer = items[0];
  const collab = items[1] || items[0];
  const topics = collections.filter((item) => item.handle && item.handle !== "all").slice(0, 4);
  const cards = (topics.length ? topics.map((item) => ({
    key: item.handle,
    title: item.title,
    body: "A place to start.",
    href: href(`/collections/${item.handle}`),
    label: "Get started",
  })) : items.slice(0, 4).map((item) => ({
    key: item.handle,
    title: item.title,
    body: stripHtml(item.body_html || "") || formatMoney(priceOf(item), brand.currency),
    href: href(`/products/${item.handle}`),
    label: "Get started",
  }))).concat([{
    key: "more",
    title: "… and more!",
    body: "",
    href: href("/collections/all"),
    label: "Explore all",
  }]);
  const portrait = brand.banner_url || brand.logo_url || photoOf(offer);
  const greeting = splitGreeting(text(brand.ukema_greeting) || "Hey Friends");
  const intro = text(brand.description) || copy.tagline || `I’m ${brand.name.trim()}.`;
  const names = pressNames(text(brand.ukema_press));
  const posts = articles.slice(0, 12);
  const about = text(brand.description) || copy.tagline || "Tell people who you are from the website editor.";

  return (
    <main className="uk-home">
      <section className="uk-hero">
        <div className="uk-hero-top">
          <div className="uk-bubble" aria-hidden="true">
            <svg viewBox="0 0 300 250" className="uk-bubble-svg">
              <path d="M22 92c8-10 16-8 18 1" fill="none" stroke="#f6c945" strokeWidth="8" strokeLinecap="round" />
              <path d="M34 118c10-8 18-5 20 3" fill="none" stroke="#f6c945" strokeWidth="8" strokeLinecap="round" />
              <path
                fill="#f6c945"
                d="M86 34c28-22 78-26 118-6 28 14 42 28 48 46 8 22 6 34 36 48l-42 16c8 28-2 62-28 82-32 24-86 26-124 4-34-20-52-58-48-98 4-36 12-68 40-92z"
              />
            </svg>
            {portrait ? <img src={portrait} alt="" /> : <span className="uk-bubble-letter">{brand.name.trim().slice(0, 1)}</span>}
          </div>
          <div>
            <h1>
              {greeting.lead}{" "}
              {greeting.mark ? <span className="uk-scribble">{greeting.mark}</span> : null}{" "}
              <span className="uk-wave" aria-hidden="true">👋</span>
            </h1>
            <p className="uk-intro">
              {intro}
              {text(brand.ukema_offer_title) ? (
                <>
                  {" "}
                  <Link href={text(brand.ukema_offer_url) || (offer ? href(`/products/${offer.handle}`) : href("/collections/all"))}>
                    <strong>{text(brand.ukema_offer_title)}</strong>
                  </Link>
                  .
                </>
              ) : null}
            </p>
          </div>
        </div>
        <article className="uk-feature">
          {photoOf(offer) ? <img src={photoOf(offer)} alt="" /> : null}
          <p className="uk-lead">{text(brand.ukema_offer_title) || offer?.title || "Start here"}</p>
          <p>{text(brand.ukema_offer_body) || (offer ? stripHtml(offer.body_html || "") : "") || (offer ? formatMoney(priceOf(offer), brand.currency) : "The thing you want people to open first.")}</p>
          <p>
            <Link className="uk-btn" href={text(brand.ukema_offer_url) || (offer ? href(`/products/${offer.handle}`) : href("/collections/all"))}>
              {text(brand.ukema_offer_button) || "Check it out"}
            </Link>
          </p>
        </article>
        {names.length ? (
          <div className="uk-press">
            <p>As featured in:</p>
            <ul>
              {names.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="uk-help" aria-labelledby="uk-help-title">
        <div className="uk-help-cols">
          <h2 id="uk-help-title">
            <span>{(text(brand.ukema_help_heading) || "How Can I Help You?").replace(/\s+\S+$/, "")}</span>
            <br />
            <span className="uk-scribble">{(text(brand.ukema_help_heading) || "How Can I Help You?").split(/\s+/).pop()}</span>
          </h2>
          <div className="uk-help-list">
            {cards.map((card, index) => (
              <Link key={card.key} href={card.href} className="uk-help-card">
                <span className="uk-blob" style={{ background: BLOBS[index % BLOBS.length] }} />
                <span>
                  <strong>{card.title}</strong>
                  {card.body ? <em>{card.body}</em> : null}
                  <span className="uk-arrow">{card.label}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {collab ? (
        <section className="uk-collab">
          {photoOf(collab) ? <img src={photoOf(collab)} alt="" /> : <div className="uk-collab-fallback" />}
          <div>
            <h2>{collab.title}</h2>
            <p>{stripHtml(collab.body_html || "") || "A closer look at something from the shop."}</p>
            <p>{formatMoney(priceOf(collab), brand.currency)}</p>
            <Link className="uk-btn" href={href(`/products/${collab.handle}`)}>Take a look</Link>
          </div>
        </section>
      ) : null}

      {brand.show_bio !== false ? (
        <section className="uk-about" id="about">
          <h2>
            Hey, I’m
            <br />
            {text(brand.ukema_about_heading) || brand.name.trim()}
          </h2>
          {about.split(/\n+/).filter(Boolean).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <Link className="uk-arrow" href={href("/policies/contact-information")}>Read my full story</Link>
        </section>
      ) : null}

      <section className="uk-posts">
        <h2>{text(brand.ukema_posts_heading) || "Latest writing"}</h2>
        {posts.length ? (
          <ul>
            {posts.map((article) => (
              <li key={article.handle}>
                <time>{when(article.published_at)}</time>
                <Link href={href(`/blogs/news/${article.handle}`)}>
                  <strong>{article.title}</strong>
                </Link>
                <Link className="uk-view" href={href(`/blogs/news/${article.handle}`)}>View</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="uk-empty">Posts you publish show up here.</p>
        )}
        <Link className="uk-arrow" href={href("/blogs/news")}>Read more</Link>
      </section>

      {items.length ? (
        <section className="uk-resources">
          <h2>From the shop</h2>
          <ul>
            {items.slice(0, 6).map((product) => (
              <li key={product.handle}>
                {photoOf(product) ? <img src={photoOf(product)} alt="" /> : null}
                <strong>{product.title}</strong>
                <p>{stripHtml(product.body_html || "") || formatMoney(priceOf(product), brand.currency)}</p>
                <Link className="uk-view" href={href(`/products/${product.handle}`)}>View</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="uk-news" id="uk-news">
        <h2>{text(brand.ukema_news_heading) || "Subscribe"}</h2>
        <p>{text(brand.ukema_news_body) || "A short note when something new is worth your time."}</p>
        <Subscribe note="By submitting this form, you’ll get emails from this shop. Unsubscribe any time." />
      </section>
    </main>
  );
}

export function UkemaCatalog(props: ListingProps) {
  return <LookCatalog {...props} prefix="uk" kicker="Shop" />;
}
