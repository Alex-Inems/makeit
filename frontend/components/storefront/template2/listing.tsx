"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { currentStoreSlug, storeFetch, storeHref } from "@/lib/storefront/client";
import { brandCopy, scrollToHash } from "@/lib/storefront/defaults";
import { discountPercent } from "@/lib/shop/money";
import { primaryVariant, sortedMedia, type StoreBrand, type StoreCollection, type StoreProduct } from "@/lib/storefront/model";
import { readOfflineCatalog, writeOfflineCatalog } from "@/lib/storefront/offline-catalog";
import { storeInitial } from "@/lib/storefront/theme";
import { StoreAdBanner } from "../ad-banner";
import { NewsletterBanner } from "../newsletter-banner";
import { HomeVideo } from "../home-video";
import { ProductCard, ProductCardSkeleton } from "./product-card";
import { ShopReviews } from "../reviews";

const SORTS = [
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low–High" },
  { id: "price-desc", label: "Price: High–Low" },
  { id: "name", label: "Name" },
] as const;

type SortId = (typeof SORTS)[number]["id"];

function dayGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function salePercent(products: StoreProduct[]) {
  let best = 0;
  for (const product of products) {
    const variant = primaryVariant(product);
    best = Math.max(best, discountPercent(variant?.price ?? 0, variant?.compare_at_price));
  }
  return best;
}

export function Template2Listing({
  heading,
  products,
  collections,
  brand,
  hero = false,
  activeCollection = "all",
  initialQuery = "",
  hasMore = false,
  loading = false,
  error = "",
  onRetry,
  onCollectionChange,
}: {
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
}) {
  const pathname = usePathname();
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortId>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [collection, setCollection] = useState(activeCollection);
  const [items, setItems] = useState(products);
  const [more, setMore] = useState(hasMore);
  const [pending, setPending] = useState(false);
  const [cachedProducts, setCachedProducts] = useState<StoreProduct[]>([]);
  const [cachedCollections, setCachedCollections] = useState<StoreCollection[]>([]);
  const [searchOpen, setSearchOpen] = useState(Boolean(initialQuery));
  const [firstName, setFirstName] = useState("");
  const [greeting, setGreeting] = useState("Welcome");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const skipFilterFetch = useRef(true);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setItems(products);
    setMore(hasMore);
  }, [products, hasMore]);

  useEffect(() => {
    setGreeting(dayGreeting());
  }, []);

  useEffect(() => {
    const key = brand.handle || currentStoreSlug() || "store";
    if (products.length) {
      writeOfflineCatalog(key, { savedAt: Date.now(), shop: brand, products, collections });
      return;
    }
    const cached = readOfflineCatalog(key);
    if (cached?.products?.length) setCachedProducts(cached.products);
    if (cached?.collections?.length) setCachedCollections(cached.collections);
  }, [brand, products, collections]);

  useEffect(() => {
    if (!hero) return;
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        const name = String(json.customer?.first_name || "").trim();
        if (name) setFirstName(name);
      })
      .catch(() => undefined);
    void storeFetch("/api/shop/engagement", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        const ids = ((json.products ?? []) as StoreProduct[]).map((item) => item.id).filter(Boolean) as string[];
        setSavedIds(ids);
      })
      .catch(() => undefined);
  }, [hero, pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (skipFilterFetch.current) {
      skipFilterFetch.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void loadPage(0, true);
    }, query.trim() ? 300 : 0);
    return () => window.clearTimeout(timer);
    // loadPage closes over the latest filters. The timer resets whenever they change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, sort, collection]);

  async function loadPage(offset: number, replace: boolean) {
    setPending(true);
    try {
      const params = new URLSearchParams({ offset: String(offset), sort, q: query.trim() });
      if (collection && collection !== "all") params.set("group", collection);
      const res = await storeFetch(`/api/shop/catalog?${params}`, undefined, pathname);
      const json = await res.json();
      const next = (json.products ?? []) as StoreProduct[];
      setItems((current) => (replace ? next : [...current, ...next]));
      setMore(Boolean(json.hasMore));
    } finally {
      setPending(false);
    }
  }

  const sourceCollections = collections.length ? collections : cachedCollections.length ? cachedCollections : collections;
  const visible = items.length ? items : cachedProducts;
  const chips = sourceCollections.filter((item) => item.handle !== "all");
  const hasFilters = Boolean(query.trim()) || (collection !== "all" && collection !== "");
  const copy = brandCopy(brand);
  const promoImage = brand.banner_url.trim() || sortedMedia(visible[0] ?? { product_media: [] })[0]?.src || "";
  const off = salePercent(visible);

  function chooseCollection(handle: string) {
    setCollection(handle);
    onCollectionChange?.(handle);
  }

  function clearFilters() {
    setQuery("");
    chooseCollection("all");
  }

  const grid = error ? (
    <div className="sf-error">
      <p>{error}</p>
      {onRetry ? (
        <button type="button" className="sf-link" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  ) : loading ? (
    <div className="sf-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: 6 }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  ) : visible.length === 0 ? (
    <div className="sf-empty">
      <p>No products found</p>
      {hasFilters ? (
        <button type="button" className="sf-link" onClick={clearFilters}>
          Clear filters
        </button>
      ) : null}
    </div>
  ) : (
    <div className="sf-grid">
      {visible.map((product, index) => (
        <ProductCard
          key={product.handle}
          product={product}
          currency={brand.currency}
          eager={index < 4}
          saved={Boolean(product.id && savedIds.includes(product.id))}
        />
      ))}
    </div>
  );

  if (hero) {
    return (
      <main className="sf-page sf-home">
        <header className="sf-home-head">
          <div className="sf-home-user">
            {brand.logo_url ? (
              <img src={brand.logo_url} alt="" className="sf-home-avatar" />
            ) : (
              <span className="sf-home-avatar is-initial" aria-hidden="true">
                {storeInitial(firstName || brand.name)}
              </span>
            )}
            <div>
              <p className="sf-home-hello">
                Hey, {firstName || "there"} <span aria-hidden="true">👋</span>
              </p>
              <p className="sf-home-day">{greeting}</p>
            </div>
          </div>
          <div className="sf-home-tools">
            <button
              type="button"
              className="sf-home-icon"
              aria-label="Search products"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((open) => !open)}
            >
              <SearchIcon />
            </button>
            <Link href={storeHref("/account", pathname)} className="sf-home-icon" aria-label="Account">
              <BellIcon />
              <span className="sf-home-dot" />
            </Link>
          </div>
        </header>

        <form className={`sf-home-search${searchOpen ? " is-open" : ""}`} role="search" onSubmit={(event) => event.preventDefault()}>
          <input
            ref={searchRef}
            className="sf-search-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products"
            aria-label="Search products"
          />
        </form>

        <section className={`sf-home-promo${promoImage ? " has-photo" : ""}`} aria-labelledby="home-promo-title">
          {promoImage ? <img src={promoImage} alt="" className="sf-home-promo-photo" /> : null}
          <div className="sf-home-promo-copy">
            <h1 id="home-promo-title">{copy.tagline || `Shop ${brand.name}`}</h1>
            <p>{off ? `up to ${off}% Off` : copy.kicker}</p>
            <a className="sf-home-promo-cta" href="#products" onClick={(event) => scrollToHash(event, "#products")}>
              {copy.ctaLabel || "Shop Now"}
            </a>
          </div>
        </section>

        <div className="sf-home-cats-head">
          <h2>Categories</h2>
          <button type="button" className="sf-home-see" onClick={() => chooseCollection("all")}>
            See all
          </button>
        </div>
        <nav className="sf-home-cats" aria-label="Collections">
          <button type="button" className={`sf-home-pill${collection === "all" ? " is-active" : ""}`} onClick={() => chooseCollection("all")}>
            All Products
          </button>
          {chips.map((item) => (
            <button
              key={item.handle}
              type="button"
              className={`sf-home-pill${collection === item.handle ? " is-active" : ""}`}
              onClick={() => chooseCollection(item.handle)}
            >
              {item.title}
            </button>
          ))}
        </nav>

        <h2 id="products" className="sf-sr-only" tabIndex={-1}>
          Products
        </h2>
        {grid}
        {more && visible.length > 0 ? (
          <div className="sf-more">
            <button type="button" className="sf-more-btn" disabled={pending} onClick={() => void loadPage(visible.length, false)}>
              {pending ? "Loading…" : "Load more"}
            </button>
          </div>
        ) : null}
        <ShopReviews />
        <HomeVideo url={brand.video_url} poster={brand.video_poster_url || brand.banner_url} />
      </main>
    );
  }

  return (
    <main className="sf-page">
      <h1 className="sf-title">{heading}</h1>
      <form className="sf-search" role="search" onSubmit={(event) => event.preventDefault()}>
        <span className="sf-search-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </span>
        <input
          className="sf-search-input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search products"
          aria-label="Search products"
        />
      </form>
      <StoreAdBanner />
      <div className="sf-toolbar">
        <div className="sf-sort">
          <button type="button" className="sf-sort-btn" aria-haspopup="listbox" aria-expanded={sortOpen} onClick={() => setSortOpen((open) => !open)}>
            Sort
          </button>
          {sortOpen ? (
            <>
              <div className="sf-sheet-backdrop" onClick={() => setSortOpen(false)} />
              <div className="sf-sheet" role="listbox" aria-label="Sort products">
                {SORTS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={sort === option.id}
                    className={sort === option.id ? "is-active" : ""}
                    onClick={() => {
                      setSort(option.id);
                      setSortOpen(false);
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
        {chips.length ? (
          <nav className="sf-chips" aria-label="Collections">
            <button type="button" className={`sf-chip${collection === "all" ? " is-active" : ""}`} onClick={() => chooseCollection("all")}>
              All
            </button>
            {chips.map((item) => (
              <button
                key={item.handle}
                type="button"
                className={`sf-chip${collection === item.handle ? " is-active" : ""}`}
                onClick={() => chooseCollection(item.handle)}
              >
                {item.title}
              </button>
            ))}
          </nav>
        ) : null}
      </div>
      <h2 id="products" className="sf-section-title" tabIndex={-1}>
        Products
      </h2>
      {grid}
      {more && visible.length > 0 ? (
        <div className="sf-more">
          <button type="button" className="sf-more-btn" disabled={pending} onClick={() => void loadPage(visible.length, false)}>
            {pending ? "Loading…" : "Load more"}
          </button>
        </div>
      ) : null}
      <StoreAdBanner />
      <NewsletterBanner brand={brand} />
    </main>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6.2 16.8h11.6l-1.2-2.1V10a4.6 4.6 0 0 0-9.2 0v4.7Z" />
      <path d="M10 16.8a2 2 0 0 0 4 0" />
    </svg>
  );
}
