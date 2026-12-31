"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { storeFetch } from "@/lib/storefront/client";
import { brandCopy } from "@/lib/storefront/defaults";
import { listableProducts, stripHtml, type StoreBrand } from "@/lib/storefront/model";
import { storeInitial } from "@/lib/storefront/theme";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { LookCatalog, overviewOf, photoOf, type ListingProps } from "./kit";
import type { UkemaArticle } from "./ukema";

type Props = ListingProps & { articles?: UkemaArticle[] };

function text(value?: string | null) {
  return String(value || "").trim();
}

function leadCopy(copy: string) {
  const clean = copy.trim();
  const cut = clean.indexOf(". ");
  const head = cut > 12 && cut < 90 ? clean.slice(0, cut + 1) : clean.split(/\s+/).slice(0, 8).join(" ");
  const rest = clean.slice(head.length).trim();
  return { head, rest };
}

function JoinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.7 5.23" />
      <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M14 11a5 5 0 0 0-7.07 0L4.81 13.12a5 5 0 0 0 7.07 7.07l1.41-1.41" />
    </svg>
  );
}

export function OrisisBar({ name }: { name: string }) {
  const href = useStoreHref();
  const [open, setOpen] = useState(false);
  return (
    <div className="or-top">
      <Link href={href("/")} className="or-logo" aria-label={`${name} home`}>
        {storeInitial(name)}
      </Link>
      <button type="button" className="or-menu" aria-label={open ? "Close menu" : "Menu"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span />
        <span />
        <span />
      </button>
      {open ? (
        <nav className="or-drawer" aria-label="Primary">
          <Link href={href("/blogs/news")} onClick={() => setOpen(false)}>Writing</Link>
          <Link href={href("/#work")} onClick={() => setOpen(false)}>Work</Link>
          <Link href={href("/#about")} onClick={() => setOpen(false)}>About</Link>
          <Link href={href("/#letters")} onClick={() => setOpen(false)}>Letters</Link>
          <Link href={href("/policies/contact-information")} onClick={() => setOpen(false)}>Contact</Link>
        </nav>
      ) : null}
    </div>
  );
}

export function OrisisFooter({ name, brand }: { name: string; brand: StoreBrand }) {
  const links = [
    ["YouTube", brand.ukema_youtube],
    ["Instagram", brand.ukema_instagram],
    ["X", brand.ukema_x],
    ["LinkedIn", brand.ukema_linkedin],
  ].filter((item): item is [string, string] => Boolean(item[1]));
  return (
    <footer className="or-foot">
      {links.length ? (
        <ul>
          {links.map(([label, url]) => (
            <li key={label}>
              <a href={url} target="_blank" rel="noreferrer">{label}</a>
            </li>
          ))}
        </ul>
      ) : null}
      <p>© {name.trim()}. All rights reserved.</p>
    </footer>
  );
}

function Letters({ label }: { label: string }) {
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

  if (status === "ok") return <p className="or-joined">You’re on the list.</p>;

  return (
    <form className="or-letters" onSubmit={(event) => void onSubmit(event)}>
      <input type="email" required value={email} placeholder="Email address" aria-label="Email address" onChange={(event) => setEmail(event.target.value)} />
      <button type="submit" disabled={status === "saving"}>{status === "saving" ? "Sending…" : label}</button>
      {status === "error" ? <p>Could not subscribe. Try again.</p> : null}
    </form>
  );
}

export function OrisisHome({ products, brand, articles = [] }: Props) {
  const href = useStoreHref();
  const copy = brandCopy(brand);
  const items = listableProducts(products);
  const posts = articles;
  const [shown, setShown] = useState(6);
  const headline = text(brand.tagline) || text(brand.ukema_greeting) || "Writing, ideas, and the work.";
  const deck = text(brand.description) || copy.tagline || "A letter when something is worth your time.";
  const about = text(brand.description) || "Tell people who you are from the website editor.";

  return (
    <main className="or-home">
      <section className="or-hero">
        <p className="or-eye">{brand.name.trim()}</p>
        <h1>{headline}</h1>
        <p className="or-deck">{deck}</p>
        <a className="or-pill" href="#letters">{text(brand.cta_label) || "Read the letters"}</a>
      </section>

      {items.length ? (
        <section className="or-block" id="work">
          <p className="or-eye">Resources</p>
          <h2>The work</h2>
          <p className="or-deck">Tools, files, and courses from {brand.name.trim()}.</p>
          <div className="or-resources">
            {items.slice(0, 4).map((product) => {
              const copy = leadCopy(overviewOf(product, "Open the page for the full overview."));
              return (
                <article key={product.handle}>
                  <Link href={href(`/products/${product.handle}`)}>
                    {photoOf(product) ? <img src={photoOf(product)} alt="" /> : <div className="or-fallback" />}
                  </Link>
                  <h3>{product.title}</h3>
                  <p>
                    {copy.rest ? <><b>{copy.head}</b> {copy.rest}</> : copy.head}
                  </p>
                  <Link className="or-join" href={href(`/products/${product.handle}`)}>
                    <JoinIcon />
                    Get {product.title}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="or-block" id="journal">
        <p className="or-eye">The blog</p>
        <h2>Explore your curiosity</h2>
        <p className="or-deck">Longer notes from the journal.</p>
        {posts.length ? (
          <>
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
                  <p>{stripHtml(article.summary_html || "")}</p>
                  <Link className="or-read" href={href(`/blogs/news/${article.handle}`)}>Read Full Post</Link>
                </article>
              ))}
            </div>
            {shown < posts.length ? (
              <button type="button" className="or-pill or-more" onClick={() => setShown((count) => count + 6)}>
                Load more
              </button>
            ) : null}
          </>
        ) : (
          <p className="or-empty">Posts you publish show up here.</p>
        )}
      </section>

      {brand.show_bio !== false ? (
        <section className="or-block or-about" id="about">
          <p className="or-eye">About me</p>
          <h2>Who is {brand.name.trim()}?</h2>
          {about.split(/\n+/).filter(Boolean).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      ) : null}

      <section className="or-block or-signup" id="letters">
        <h2>Get the letters</h2>
        <p className="or-deck">{text(brand.ukema_news_body) || "A short note when there is something new."}</p>
        <Letters label="Receive the letters" />
      </section>
    </main>
  );
}

export function OrisisCatalog(props: ListingProps) {
  return <LookCatalog {...props} prefix="or" kicker="The work" />;
}
