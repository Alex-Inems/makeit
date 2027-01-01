"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { currentStoreSlug, storeFetch } from "@/lib/storefront/client";
import { type StoreBrand, type StoreCollection, type StoreProduct } from "@/lib/storefront/model";
import { readOfflineCatalog, writeOfflineCatalog } from "@/lib/storefront/offline-catalog";
import { StoreAdBanner } from "./ad-banner";
import { StoreCloser, StoreHero } from "./hero";
import { NewsletterBanner } from "./newsletter-banner";
import { TrustRow } from "./trust-row";
import { HomeVideo } from "./home-video";
import { ProductCard, ProductCardSkeleton } from "./product-card";
import { ProductSheet } from "./product-sheet";
import { ShopReviews } from "./reviews";
import { Template2Listing } from "./template2/listing";
import { FormrestCatalog, FormrestHome } from "./formrest/home";
import { FolioCatalog, FolioHome } from "./looks/folio";
import { AkokoCatalog, AkokoHome } from "./looks/akoko";
import { CampusCatalog, CampusHome } from "./looks/campus";
import { UkemaCatalog, UkemaHome, type UkemaArticle } from "./looks/ukema";
import { OrisisCatalog, OrisisHome } from "./looks/orisis";
import { useStoreTemplate } from "@/lib/storefront/use-store-template";
import { parseStoreLook } from "@/lib/storefront/templates";

const SORTS = [
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: Low–High" },
  { id: "price-desc", label: "Price: High–Low" },
  { id: "name", label: "Name" },
] as const;

type SortId = (typeof SORTS)[number]["id"];

export function ProductListing(props: Parameters<typeof ClassicProductListing>[0]) {
  const template = useStoreTemplate();
  const preview = useSearchParams().get("preview_template");
  const look = parseStoreLook(preview) || parseStoreLook(props.brand.store_look);
  if (look === "formrest") return props.hero ? <FormrestHome {...props} /> : <FormrestCatalog {...props} />;
  if (look === "folio") return props.hero ? <FolioHome {...props} /> : <FolioCatalog {...props} />;
  if (look === "akoko") return props.hero ? <AkokoHome {...props} /> : <AkokoCatalog {...props} />;
  if (look === "campus") return props.hero ? <CampusHome {...props} /> : <CampusCatalog {...props} />;
  if (look === "ukema") return props.hero ? <UkemaHome {...props} /> : <UkemaCatalog {...props} />;
  if (look === "orisis") return props.hero ? <OrisisHome {...props} /> : <OrisisCatalog {...props} />;
  if (template === "2") return <Template2Listing {...props} />;
  return <ClassicProductListing {...props} />;
}

function ClassicProductListing({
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
  articles?: UkemaArticle[];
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
  const storeHref = useStoreHref();
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortId>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [collection, setCollection] = useState(activeCollection);
  const [items, setItems] = useState(products);
  const [more, setMore] = useState(hasMore);
  const [pending, setPending] = useState(false);
  const [picked, setPicked] = useState<StoreProduct | null>(null);
  const tuntun = (brand.store_look || "tuntun") === "tuntun";
  const [cachedProducts, setCachedProducts] = useState<StoreProduct[]>([]);
  const [cachedCollections, setCachedCollections] = useState<StoreCollection[]>([]);
  const skipFilterFetch = useRef(true);

  useEffect(() => {
    setItems(products);
    setMore(hasMore);
  }, [products, hasMore]);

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
  const loaded = items.length ? items : cachedProducts;
  const homeLimit = tuntun && hero ? 10 : loaded.length;
  const visible = loaded.slice(0, homeLimit);
  const chips = sourceCollections.filter((item) => item.handle !== "all");
  const hasFilters = Boolean(query.trim()) || (collection !== "all" && collection !== "");

  function chooseCollection(handle: string) {
    setCollection(handle);
    onCollectionChange?.(handle);
  }

  function clearFilters() {
    setQuery("");
    chooseCollection("all");
  }

  return (
    <main className="sf-page">
      {hero ? <StoreHero brand={brand} /> : <h1 className="sf-title">{heading}</h1>}
      {hero && !tuntun ? <TrustRow brand={brand} /> : null}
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
            <ProductCard
              key={product.handle}
              product={product}
              currency={brand.currency}
              eager={index < 4}
              onOpen={tuntun ? setPicked : undefined}
            />
          ))}
        </div>
      )}
      {tuntun && hero && (loaded.length > homeLimit || more) ? (
        <div className="sf-more">
          <Link href={storeHref("/collections/all", pathname)} className="sf-more-btn">
            View more
          </Link>
        </div>
      ) : more && visible.length > 0 ? (
        <div className="sf-more">
          <button type="button" className="sf-more-btn" disabled={pending} onClick={() => void loadPage(items.length || loaded.length, false)}>
            {pending ? "Loading…" : "Load more"}
          </button>
        </div>
      ) : null}
      <ShopReviews />
      {hero ? <HomeVideo url={brand.video_url} poster={brand.video_poster_url || brand.banner_url} /> : null}
      {hero ? <StoreCloser brand={brand} /> : <NewsletterBanner brand={brand} />}
      {picked ? <ProductSheet product={picked} currency={brand.currency} onClose={() => setPicked(null)} /> : null}
    </main>
  );
}
