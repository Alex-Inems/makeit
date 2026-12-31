"use client";

import Link from "next/link";
import { formatMoney } from "@/lib/shop/money";
import { brandCopy } from "@/lib/storefront/defaults";
import { listableProducts, stripHtml, type StoreBrand, type StoreProduct } from "@/lib/storefront/model";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { NewsletterForm } from "../newsletter-form";
import { LookCatalog, photoOf, priceOf, type ListingProps } from "./kit";

export type UkemaArticle = {
  handle: string;
  title: string;
  summary_html?: string | null;
  published_at?: string | null;
};

type Props = ListingProps & { articles?: UkemaArticle[] };

function text(value?: string | null) {
  return String(value || "").trim();
}

function when(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function pressNames(value: string) {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function socials(brand: StoreBrand) {
  return [
    ["YouTube", brand.ukema_youtube],
    ["Instagram", brand.ukema_instagram],
    ["TikTok", brand.ukema_tiktok],
    ["X", brand.ukema_x],
    ["LinkedIn", brand.ukema_linkedin],
  ].filter((item): item is [string, string] => Boolean(item[1]));
}

export function UkemaHome({ products, collections, brand, articles = [] }: Props) {
  const href = useStoreHref();
  const copy = brandCopy(brand);
  const items = listableProducts(products);
  const offer = items[0];
  const collab = items[1] || items[0];
  const topics = collections.filter((item) => item.handle && item.handle !== "all").slice(0, 5);
  const cards = topics.length
    ? topics.map((item) => ({
        key: item.handle,
        title: item.title,
        body: "Open this collection.",
        href: href(`/collections/${item.handle}`),
      }))
    : items.slice(0, 4).map((item) => ({
        key: item.handle,
        title: item.title,
        body: stripHtml(item.body_html || "") || formatMoney(priceOf(item), brand.currency),
        href: href(`/products/${item.handle}`),
      }));
  const portrait = brand.banner_url || photoOf(offer);
  const greeting = text(brand.ukema_greeting) || "Hey friends";
  const intro = text(brand.description) || copy.tagline || `I’m ${brand.name.trim()}. This is the work, the writing, and the things you can start with.`;
  const offerTitle = text(brand.ukema_offer_title) || offer?.title || "Start here";
  const offerBody =
    text(brand.ukema_offer_body) ||
    (offer ? stripHtml(offer.body_html || "") : "") ||
    (offer ? formatMoney(priceOf(offer), brand.currency) : "One place for the offer you want people to see first.");
  const offerButton = text(brand.ukema_offer_button) || brand.cta_label || "See it";
  const offerUrl = text(brand.ukema_offer_url) || (offer ? href(`/products/${offer.handle}`) : href("/collections/all"));
  const names = pressNames(text(brand.ukema_press));
  const posts = articles.slice(0, 12);
  const links = socials(brand);

  return (
    <main className="uk-home">
      <section className="uk-hero">
        <div className="uk-hero-copy">
          <h1>{greeting}</h1>
          <p>{intro}</p>
        </div>
        {portrait ? <img className="uk-portrait" src={portrait} alt="" /> : <div className="uk-portrait uk-portrait-empty" />}
      </section>

      <section className="uk-offer">
        <div>
          <p className="uk-kicker">Start here</p>
          <h2>{offerTitle}</h2>
          <p>{offerBody}</p>
          <Link href={offerUrl}>{offerButton}</Link>
        </div>
        {photoOf(offer) ? <img src={photoOf(offer)} alt="" /> : null}
      </section>

      {names.length ? (
        <section className="uk-press" aria-label="As featured in">
          <p>As featured in</p>
          <ul>
            {names.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="uk-help">
        <h2>{text(brand.ukema_help_heading) || "How can I help you?"}</h2>
        <div className="uk-help-grid">
          {cards.length ? (
            cards.map((card) => (
              <Link key={card.key} href={card.href} className="uk-help-card">
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </Link>
            ))
          ) : (
            <p className="uk-empty">Add a collection or a product and it shows up here.</p>
          )}
          <Link href={href("/collections/all")} className="uk-help-card uk-help-more">
            <h3>… and more</h3>
            <p>The rest of the shop.</p>
          </Link>
        </div>
      </section>

      {collab ? (
        <section className="uk-collab">
          <div>
            <p className="uk-kicker">From the shop</p>
            <h2>{collab.title}</h2>
            <p>{stripHtml(collab.body_html || "") || formatMoney(priceOf(collab), brand.currency)}</p>
            <Link href={href(`/products/${collab.handle}`)}>View</Link>
          </div>
          {photoOf(collab) ? <img src={photoOf(collab)} alt="" /> : null}
        </section>
      ) : null}

      {brand.show_bio !== false ? (
        <section className="uk-about" id="about">
          <h2>{text(brand.ukema_about_heading) || `Hey, I’m ${brand.name.trim()}`}</h2>
          <p>{text(brand.description) || copy.tagline || "Tell people who you are from the website editor."}</p>
          {links.length ? (
            <ul className="uk-social">
              {links.map(([label, url]) => (
                <li key={label}>
                  <a href={url} target="_blank" rel="noreferrer">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <section className="uk-posts">
        <div className="uk-posts-head">
          <h2>{text(brand.ukema_posts_heading) || "Latest writing"}</h2>
          <Link href={href("/blogs/news")}>All posts</Link>
        </div>
        {posts.length ? (
          <ul>
            {posts.map((article) => (
              <li key={article.handle}>
                <time>{when(article.published_at)}</time>
                <Link href={href(`/blogs/news/${article.handle}`)}>
                  <strong>{article.title}</strong>
                  <span>View</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="uk-empty">Blog posts you publish show up here, newest first.</p>
        )}
      </section>

      <section className="uk-news">
        <h2>{text(brand.ukema_news_heading) || "Stay in the loop"}</h2>
        <p>{text(brand.ukema_news_body) || "A short note when something new is worth your time."}</p>
        <NewsletterForm />
      </section>
    </main>
  );
}

export function UkemaCatalog(props: ListingProps) {
  return <LookCatalog {...props} prefix="uk" kicker="Shop" />;
}
