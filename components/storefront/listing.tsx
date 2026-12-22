"use client";

import { useEffect, useMemo, useState } from "react";
import { currentStoreSlug } from "@/lib/storefront/client";
import { collectionHandles, sortedMedia, type StoreBrand, type StoreCollection, type StoreProduct } from "@/lib/storefront/model";
import { readOfflineCatalog, writeOfflineCatalog } from "@/lib/storefront/offline-catalog";
import { StoreAdBanner } from "./ad-banner";
import { StoreCloser, StoreHero } from "./hero";
import { HomeVideo } from "./home-video";
import { ProductCard, ProductCardSkeleton } from "./product-card";
import { ShopReviews } from "./reviews";

const SORTS = [
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low–High" },
  { id: "price-desc", label: "Price: High–Low" },
  { id: "name", label: "Name" },
] as const;

type SortId = (typeof SORTS)[number]["id"];

function variantPrice(product: StoreProduct) {
  return product.product_variants?.[0]?.price ?? 0;
}

export function ProductListing({
  heading,
  products,
  collections,
  brand,
  hero = false,
  activeCollection = "all",
  initialQuery = "",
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
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onCollectionChange?: (handle: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortId>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [collection, setCollection] = useState(activeCollection);
  const [cachedProducts, setCachedProducts] = useState<StoreProduct[]>([]);
  const [cachedCollections, setCachedCollections] = useState<StoreCollection[]>([]);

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

  const sourceProducts = products.length ? products : cachedProducts;
  const sourceCollections = collections.length ? collections : cachedCollections.length ? cachedCollections : collections;
  const chips = sourceCollections.filter((item) => item.handle !== "all");
  const hasFilters = Boolean(query.trim()) || (collection !== "all" && collection !== "");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const selected = sourceCollections.find((item) => item.handle === collection);
    const members = collection !== "all" && selected ? new Set(collectionHandles(selected)) : null;
    const filtered = sourceProducts.filter((product) => {
      if (!sortedMedia(product).length) return false;
      if (members && !members.has(product.handle)) return false;
      if (needle && !product.title.toLowerCase().includes(needle) && !(product.body_html || "").toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
    const sorted = filtered.slice().sort((a, b) => {
      if (sort === "price-asc") return variantPrice(a) - variantPrice(b);
      if (sort === "price-desc") return variantPrice(b) - variantPrice(a);
      if (sort === "name") return a.title.localeCompare(b.title);
      return String(b.created_at || "").localeCompare(String(a.created_at || ""));
    });
    return sorted;
  }, [sourceProducts, query, sort, collection, sourceCollections]);

  function chooseCollection(handle: string) {
    setCollection(handle);
    onCollectionChange?.(handle);
  }

  function clearFilters() {
    setQuery("");
    chooseCollection("all");
  }

  const promoHero = hero && brand.hero_style === "promo";
  const adImage = sortedMedia(sourceProducts.find((product) => sortedMedia(product).length) ?? {})[0]?.src || undefined;

  return (
    <main className="sf-page">
      {hero && !promoHero ? <StoreHero brand={brand} /> : null}
      {hero ? null : <h1 className="sf-title">{heading}</h1>}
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
      <StoreAdBanner brand={brand} image={adImage} />
      {promoHero ? <StoreHero brand={brand} /> : null}
      {hero ? <ShopReviews /> : null}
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
      {error ? (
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
            <ProductCard key={product.handle} product={product} currency={brand.currency} eager={index < 4} />
          ))}
        </div>
      )}
      {hero ? <HomeVideo url={brand.video_url} poster={brand.video_poster_url || brand.banner_url} /> : null}
      {hero ? <StoreCloser brand={brand} /> : null}
    </main>
  );
}
