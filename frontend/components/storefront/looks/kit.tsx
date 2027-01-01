"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch } from "@/lib/storefront/client";
import { gridImageSrc } from "@/lib/storefront/images";
import {
  listableProducts,
  primaryVariant,
  productPurchasable,
  sortedMedia,
  stripHtml,
  type StoreBrand,
  type StoreCollection,
  type StoreProduct,
} from "@/lib/storefront/model";
import { productCardCta, productTypeChip, takenLine } from "@/lib/storefront/product-type";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { ProductImage } from "../placeholder";
import type { ReviewItem } from "../reviews";

export type JournalArticle = {
  handle: string;
  title: string;
  summary_html?: string | null;
  body_html?: string | null;
  published_at?: string | null;
  image_src?: string | null;
};

export type ListingProps = {
  heading: string;
  products: StoreProduct[];
  collections: StoreCollection[];
  brand: StoreBrand;
  hero?: boolean;
  activeCollection?: string;
  initialQuery?: string;
  hasMore?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onCollectionChange?: (handle: string) => void;
};

export function photoOf(product?: StoreProduct | null) {
  return product ? sortedMedia(product)[0]?.src || "" : "";
}

export function priceOf(product: StoreProduct) {
  return primaryVariant(product)?.price ?? 0;
}

export function overviewOf(product?: StoreProduct | null, fallback = "") {
  const text = stripHtml(product?.body_html);
  return text || fallback;
}

export function tagValue(product: StoreProduct | null | undefined, label: string) {
  const needle = `${label.toLowerCase()}:`;
  const match = (product?.tags || []).find((tag) => tag.toLowerCase().startsWith(needle));
  return match ? match.slice(match.indexOf(":") + 1).trim() : "";
}

function cartCount(lines: Array<{ quantity?: number }>) {
  return lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
}

export function LookCard({
  product,
  currency,
  prefix,
  detail = false,
}: {
  product: StoreProduct;
  currency: string;
  prefix: string;
  detail?: boolean;
}) {
  const pathname = usePathname();
  const href = useStoreHref();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const variant = primaryVariant(product);
  const media = sortedMedia(product)[0];
  const inStock = productPurchasable(product);
  const chip = productTypeChip(product);

  async function add(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!variant?.id || adding) return;
    setAdding(true);
    try {
      const res = await storeFetch(
        "/api/shop/cart",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variant_id: variant.id, quantity: 1 }),
        },
        pathname,
      );
      const json = await res.json();
      window.dispatchEvent(new CustomEvent("makeit:cart", { detail: { count: cartCount(json.lines ?? []) } }));
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className={`${prefix}-card`}>
      <div className={`${prefix}-card-media`}>
        <Link href={href(`/products/${product.handle}`)} aria-label={product.title}>
          {media?.src ? <ProductImage src={gridImageSrc(media.src)} fallback={media.src} alt={media.alt || product.title} /> : null}
        </Link>
        {chip ? <span className={`${prefix}-chip`}>{chip}</span> : null}
        {inStock && variant?.id ? (
          <button type="button" className={`${prefix}-card-add`} onClick={(event) => void add(event)} disabled={adding}>
            {adding ? "Adding…" : added ? "Added" : productCardCta(product)}
          </button>
        ) : null}
      </div>
      <Link href={href(`/products/${product.handle}`)} className={`${prefix}-card-meta${detail ? " is-detail" : ""}`}>
        <h3>{product.title}</h3>
        <p>{formatMoney(priceOf(product), currency)}</p>
        {detail ? <span className={`${prefix}-card-blurb`}>{overviewOf(product)}</span> : null}
        {detail ? <span className={`${prefix}-card-count`}>{takenLine(product, Number(product.sales_count || 0))}</span> : null}
      </Link>
    </article>
  );
}

export function LookCatalog({
  heading,
  products,
  collections,
  brand,
  prefix,
  kicker,
  detail = false,
  activeCollection = "all",
  initialQuery = "",
  loading = false,
  error = "",
  onRetry,
  onCollectionChange,
}: ListingProps & { prefix: string; kicker: string; detail?: boolean }) {
  const href = useStoreHref();
  const [query, setQuery] = useState(initialQuery);
  const chips = collections.filter((item) => item.handle !== "all");
  const visible = listableProducts(products).filter((product) => product.title.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className={`${prefix}-home ${prefix}-catalog`}>
      <section className={`${prefix}-section`}>
        <p className={`${prefix}-kicker`}>{kicker}</p>
        <h1>{heading}</h1>
        <form className={`${prefix}-search`} role="search" onSubmit={(event) => event.preventDefault()}>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" aria-label="Search products" />
        </form>
        {chips.length ? (
          <nav className={`${prefix}-chips`} aria-label="Collections">
            <Link href={href("/collections/all")} className={activeCollection === "all" ? "is-on" : ""} onClick={() => onCollectionChange?.("all")}>
              All
            </Link>
            {chips.map((item) => (
              <Link
                key={item.handle}
                href={href(`/collections/${item.handle}`)}
                className={activeCollection === item.handle ? "is-on" : ""}
                onClick={() => onCollectionChange?.(item.handle)}
              >
                {item.title}
              </Link>
            ))}
          </nav>
        ) : null}
        {error ? (
          <p className={`${prefix}-empty`}>
            {error}{" "}
            {onRetry ? (
              <button type="button" onClick={onRetry}>
                Try again
              </button>
            ) : null}
          </p>
        ) : loading ? (
          <p className={`${prefix}-empty`}>Loading…</p>
        ) : visible.length ? (
          <div className={`${prefix}-grid`}>
            {visible.map((product) => (
              <LookCard key={product.handle} product={product} currency={brand.currency} prefix={prefix} detail={detail} />
            ))}
          </div>
        ) : (
          <p className={`${prefix}-empty`}>Nothing here yet.</p>
        )}
      </section>
    </main>
  );
}

export function useShopReviews() {
  const pathname = usePathname();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [summary, setSummary] = useState({ count: 0, average: 0 });

  useEffect(() => {
    void storeFetch("/api/shop/reviews", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setReviews(Array.isArray(json.reviews) ? json.reviews : []);
        setSummary(json.summary ?? { count: 0, average: 0 });
      })
      .catch(() => undefined);
  }, [pathname]);

  return { reviews, summary };
}

export function LookReviews({
  prefix,
  title,
  empty,
}: {
  prefix: string;
  title: string;
  empty: string;
}) {
  const { reviews, summary } = useShopReviews();
  return (
    <section className={`${prefix}-section ${prefix}-reviews`}>
      <p className={`${prefix}-kicker`}>Reviews</p>
      <div className={`${prefix}-section-head`}>
        <h2>{title}</h2>
        {summary.count ? (
          <p>
            {summary.average.toFixed(1)} ★ · {summary.count}
          </p>
        ) : null}
      </div>
      {reviews.length ? (
        <div className={`${prefix}-review-grid`}>
          {reviews.slice(0, 6).map((review) => (
            <article key={review.id} className={`${prefix}-review`}>
              <p className={`${prefix}-stars`}>{"★★★★★".slice(0, review.rating)}{"☆☆☆☆☆".slice(0, 5 - review.rating)}</p>
              {review.title ? <h3>{review.title}</h3> : null}
              <p>{review.body}</p>
              <span>{review.author_name}</span>
            </article>
          ))}
        </div>
      ) : (
        <p className={`${prefix}-empty`}>{empty}</p>
      )}
    </section>
  );
}

export function LookFaq({
  prefix,
  title,
  items,
}: {
  prefix: string;
  title: string;
  items: Array<{ q: string; a: string }>;
}) {
  const [open, setOpen] = useState(0);
  return (
    <section className={`${prefix}-faq`}>
      <h2>{title}</h2>
      {items.map((item, index) => (
        <div key={item.q} className={`${prefix}-faq-item`}>
          <button type="button" aria-expanded={open === index} onClick={() => setOpen(open === index ? -1 : index)}>
            {item.q}
          </button>
          {open === index ? <p>{item.a}</p> : null}
        </div>
      ))}
    </section>
  );
}

export function LookSection({ prefix, children }: { prefix: string; children: ReactNode }) {
  return <section className={`${prefix}-section`}>{children}</section>;
}
