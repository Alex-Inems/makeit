"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState, type MouseEvent } from "react";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch } from "@/lib/storefront/client";
import { brandCopy } from "@/lib/storefront/defaults";
import { gridImageSrc } from "@/lib/storefront/images";
import {
  collectionHandles,
  listableProducts,
  primaryVariant,
  productPurchasable,
  sortedMedia,
  stripHtml,
  type StoreBrand,
  type StoreCollection,
  type StoreProduct,
} from "@/lib/storefront/model";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { ProductImage } from "../placeholder";

type ListingProps = {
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

function photoOf(product?: StoreProduct | null) {
  return product ? sortedMedia(product)[0]?.src || "" : "";
}

function priceOf(product: StoreProduct) {
  return primaryVariant(product)?.price ?? 0;
}

function optionOf(product: StoreProduct) {
  const variant = primaryVariant(product);
  const option = variant?.option1 || variant?.title;
  return option && option !== "Default Title" ? option : "";
}

function cartCount(lines: Array<{ quantity?: number }>) {
  return lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
}

function collectionPhoto(collection: StoreCollection, products: StoreProduct[]) {
  if (collection.image_src) return collection.image_src;
  const handles = collectionHandles(collection);
  const match = products.find((product) => handles.includes(product.handle));
  return photoOf(match) || photoOf(products[0]);
}

function FormrestCard({ product, currency }: { product: StoreProduct; currency: string }) {
  const pathname = usePathname();
  const href = useStoreHref();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const variant = primaryVariant(product);
  const media = sortedMedia(product)[0];
  const inStock = productPurchasable(product);
  const option = optionOf(product);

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
    <article className="fr-card">
      <div className="fr-card-media">
        <Link href={href(`/products/${product.handle}`)} aria-label={product.title}>
          {media?.src ? <ProductImage src={gridImageSrc(media.src)} fallback={media.src} alt={media.alt || product.title} /> : null}
        </Link>
        {!inStock ? <span className="fr-sold">Sold out</span> : null}
        {inStock && variant?.id ? (
          <button type="button" className="fr-card-add" onClick={(event) => void add(event)} disabled={adding}>
            {adding ? "Adding…" : added ? "Added" : "Add to cart"}
          </button>
        ) : null}
      </div>
      <Link href={href(`/products/${product.handle}`)} className="fr-card-meta">
        <h3>{product.title}</h3>
        <p>{formatMoney(priceOf(product), currency)}</p>
      </Link>
      {option ? <p className="fr-card-option">{option}</p> : null}
    </article>
  );
}

export function FormrestHome({ products, collections, brand }: ListingProps) {
  const href = useStoreHref();
  const copy = brandCopy(brand);
  const items = listableProducts(products);
  const chips = collections.filter((item) => item.handle !== "all");
  const storeName = brand.name.trim();
  const slides = useMemo(() => {
    const frames = [
      brand.banner_url
        ? {
            src: brand.banner_url,
            kicker: "The living edit",
            title: ["Room for", "the everyday."],
            body: "Pieces to settle into. Space to make your own.",
            cta: "Explore catalog",
          }
        : null,
      ...items.slice(0, 3).map((product, index) => ({
        src: photoOf(product),
        kicker: index === 0 ? "A corner of your own" : index === 1 ? "Stay a little longer." : "Made for gathering",
        title: index === 0 ? ["Stay a little", "longer."] : index === 1 ? ["Good things", "come together."] : [product.title, ""],
        body: index === 0 ? "A favourite seat. A quiet moment, just for you." : index === 1 ? "From the first coffee to the last conversation." : copy.tagline,
        cta: `Meet ${product.title}`,
      })),
    ].filter((item): item is { src: string; kicker: string; title: string[]; body: string; cta: string } => Boolean(item?.src));
    return frames.length
      ? frames
      : [{ src: "", kicker: copy.kicker, title: [storeName, ""], body: copy.tagline, cta: "Explore catalog" }];
  }, [brand.banner_url, copy.kicker, copy.tagline, items, storeName]);
  const [slide, setSlide] = useState(0);
  const [tone, setTone] = useState(0);
  const [spot, setSpot] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const current = slides[slide] || slides[0];
  const featured = items.slice(0, 4);
  const corner = items.slice(0, Math.min(3, items.length));
  const pair = items.slice(0, 2);
  const spotlight = items[Math.min(3, Math.max(items.length - 1, 0))] || items[0];
  const tiles = [
    { handle: "all", title: "All pieces", image: photoOf(items[0]), blurb: "Browse the full catalog" },
    ...chips.map((collection) => ({
      handle: collection.handle,
      title: collection.title,
      image: collectionPhoto(collection, items),
      blurb: "Shop this collection",
    })),
  ].slice(0, 4);
  const tones = [
    { id: "sage", label: "Sage & oat", chip: "#87906c", title: "Softly grounded.", body: "Muted green, warm cloth and a little natural grain.", note: "SAGE / OAT / OAK" },
    { id: "blue", label: "Blue & cream", chip: "#8799b0", title: "A cooler kind of calm.", body: "Dusty blue, a creamy seat and room for the light to move.", note: "BLUE / CREAM / WALNUT" },
    { id: "clay", label: "Clay & timber", chip: "#bd8065", title: "Warmth to gather around.", body: "Earthy colour, warm timber and a place at the table.", note: "CLAY / SAND / TIMBER" },
  ];
  const faqs = [
    {
      q: "How do I place an order?",
      a: "Add pieces to your cart, then check out with your name, phone, and delivery address. Payment options are shown at checkout.",
    },
    {
      q: "How does delivery work?",
      a: brand.city ? `Orders ship from ${brand.city}. Delivery times depend on your location.` : "Delivery times depend on your location. The store confirms delivery after you place the order.",
    },
    {
      q: "Where can I ask a question?",
      a: brand.phone ? `Message ${storeName} on WhatsApp or use the contact page.` : `Use the contact page to send a question to ${storeName}.`,
    },
  ];
  const catalogHref = href("/collections/all");
  const slideProduct = items[Math.max(slide - (brand.banner_url ? 1 : 0), 0)];
  const slideHref = slide === 0 || !slideProduct ? catalogHref : href(`/products/${slideProduct.handle}`);

  return (
    <main className="fr-home">
      <section className={`fr-hero${brand.banner_url && slide === 0 ? " is-photo" : " is-product"}`} aria-roledescription="carousel" aria-label="Hero slider">
        {current.src ? <img src={current.src} alt="" /> : <div className="fr-hero-fallback" />}
        <div className="fr-hero-scrim" />
        <div className="fr-hero-inner">
          <p className="fr-hero-kicker">{current.kicker}</p>
          <h1>
            {current.title.filter(Boolean).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
          <p className="fr-hero-copy">{current.body}</p>
          <Link href={slideHref} className="fr-hero-cta">
            {current.cta}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        {slides.length > 1 ? (
          <div className="fr-hero-nav">
            <button type="button" aria-label="Previous slide" onClick={() => setSlide((value) => (value - 1 + slides.length) % slides.length)}>
              ‹
            </button>
            <button type="button" aria-label="Next slide" onClick={() => setSlide((value) => (value + 1) % slides.length)}>
              ›
            </button>
          </div>
        ) : null}
      </section>

      <section className="fr-section">
        <h2>Find your starting point.</h2>
        <div className={`fr-collections${tiles.length < 3 ? " is-few" : ""}`}>
          {tiles.map((collection) => (
            <Link
              key={collection.handle}
              href={href(collection.handle === "all" ? "/collections/all" : `/collections/${collection.handle}`)}
              className="fr-collection"
            >
              <div className="fr-collection-media">{collection.image ? <img src={collection.image} alt="" /> : null}</div>
              <h3>
                <span>{collection.title}</span>
                <span aria-hidden="true">→</span>
              </h3>
              <p>{collection.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="fr-section" id="products">
        <p className="fr-kicker">The considered edit</p>
        <div className="fr-section-head">
          <h2>Good company.</h2>
          <Link href={catalogHref}>All pieces</Link>
        </div>
        {featured.length ? (
          <div className="fr-grid">
            {featured.map((product) => (
              <FormrestCard key={product.handle} product={product} currency={brand.currency} />
            ))}
          </div>
        ) : (
          <p className="fr-empty">No products yet.</p>
        )}
      </section>

      <section className={`fr-colour is-${tones[tone].id}`}>
        <div className="fr-colour-intro">
          <p className="fr-kicker">The colour edit</p>
          <h2>
            A little colour.
            <br />
            A different feeling.
          </h2>
          <p>
            Start with a shade that feels like you.
            <br />
            Let the room follow.
          </p>
          <div className="fr-tabs" role="tablist" aria-label="Colour studies">
            {tones.map((item, index) => (
              <button key={item.id} type="button" role="tab" aria-selected={tone === index} className={tone === index ? "is-on" : ""} onClick={() => setTone(index)}>
                <i style={{ background: item.chip }} />
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="fr-colour-panel">
          {photoOf(items[tone] || items[0]) ? <img src={photoOf(items[tone] || items[0])} alt="" /> : null}
          <div>
            <h3>{tones[tone].title}</h3>
            <p>{tones[tone].body}</p>
            <p className="fr-kicker">{tones[tone].note}</p>
          </div>
        </div>
      </section>

      {corner.length ? (
        <section className="fr-section">
          <p className="fr-kicker">In good company</p>
          <h2>A corner, all yours.</h2>
          <p className="fr-lead">A seat. A little light. Somewhere for your book. Bring it together, one piece at a time.</p>
          <div className="fr-corner">
            <div className="fr-corner-media">
              {brand.banner_url || photoOf(corner[0]) ? <img src={brand.banner_url || photoOf(corner[0])} alt="" /> : null}
              {corner.map((product, index) => (
                <button
                  key={product.handle}
                  type="button"
                  className={`fr-hotspot is-${index + 1}${spot === index ? " is-on" : ""}`}
                  onClick={() => setSpot(index)}
                >
                  {String(index + 1).padStart(2, "0")}
                </button>
              ))}
            </div>
            <div className="fr-corner-list">
              <h3>
                The room edit / {corner.length} {corner.length === 1 ? "piece" : "pieces"}
              </h3>
              {corner.map((product, index) => (
                <Link key={product.handle} href={href(`/products/${product.handle}`)} className={spot === index ? "is-on" : ""} onMouseEnter={() => setSpot(index)}>
                  {photoOf(product) ? <img src={photoOf(product)} alt="" /> : null}
                  <div>
                    <strong>{product.title}</strong>
                    <span>{formatMoney(priceOf(product), brand.currency)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {pair.length === 2 ? (
        <section className="fr-compare">
          <p className="fr-kicker">Size and space</p>
          <h2>
            A clearer view.
            <br />
            A better fit.
          </h2>
          <p>Two pieces. One store. Start with the pieces themselves.</p>
          <div className="fr-compare-grid">
            {pair.map((product) => (
              <Link key={product.handle} href={href(`/products/${product.handle}`)} className="fr-compare-card">
                {photoOf(product) ? <img src={photoOf(product)} alt="" /> : null}
                <h3>{product.title}</h3>
                <p>{formatMoney(priceOf(product), brand.currency)}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {spotlight ? (
        <section className="fr-spotlight">
          <div>
            <p className="fr-kicker">Small object. Big character.</p>
            <h2>A bright little idea.</h2>
            <p>{stripHtml(spotlight.body_html).slice(0, 140) || "A rounded silhouette. A softer point of view."}</p>
            <Link href={href(`/products/${spotlight.handle}`)} className="fr-hero-cta is-dark">
              Meet {spotlight.title}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
          {photoOf(spotlight) ? <img src={photoOf(spotlight)} alt={spotlight.title} /> : null}
        </section>
      ) : null}

      {items.length ? (
        <section className="fr-section">
          <p className="fr-kicker">Materials and details</p>
          <h2>Closer to the things you touch.</h2>
          <div className="fr-details">
            {items.slice(0, 3).map((product) => (
              <Link key={product.handle} href={href(`/products/${product.handle}`)}>
                {photoOf(product) ? <img src={photoOf(product)} alt="" /> : null}
                <h3>{product.title}</h3>
                <p>Explore the collection</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="fr-rhythm">
        <p className="fr-kicker">The everyday, reimagined</p>
        <h2>Same home. A new rhythm.</h2>
        <div className="fr-rhythm-grid">
          {items.slice(0, 2).map((product, index) => (
            <Link key={product.handle} href={href(`/products/${product.handle}`)}>
              {photoOf(product) ? <img src={photoOf(product)} alt="" /> : null}
              <p className="fr-kicker">{index === 0 ? "01 / Let the day in" : "02 / A softer end to the day"}</p>
              <h3>{index === 0 ? "Let the evening linger." : product.title}</h3>
            </Link>
          ))}
        </div>
      </section>

      <section className="fr-faq">
        <h2>A little clarity.</h2>
        <p>A few helpful details about ordering from {storeName}.</p>
        {faqs.map((item, index) => (
          <div key={item.q} className="fr-faq-item">
            <button type="button" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? -1 : index)}>
              {item.q}
            </button>
            {openFaq === index ? <p>{item.a}</p> : null}
          </div>
        ))}
      </section>
    </main>
  );
}

export function FormrestCatalog({
  heading,
  products,
  collections,
  brand,
  activeCollection = "all",
  initialQuery = "",
  loading = false,
  error = "",
  onRetry,
  onCollectionChange,
}: ListingProps) {
  const href = useStoreHref();
  const [query, setQuery] = useState(initialQuery);
  const chips = collections.filter((item) => item.handle !== "all");
  const visible = listableProducts(products).filter((product) => product.title.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className="fr-home fr-catalog">
      <section className="fr-section">
        <p className="fr-kicker">Catalog</p>
        <h1>{heading}</h1>
        <form className="fr-search" role="search" onSubmit={(event) => event.preventDefault()}>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" aria-label="Search products" />
        </form>
        {chips.length ? (
          <nav className="fr-chips" aria-label="Collections">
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
          <p className="fr-empty">
            {error}{" "}
            {onRetry ? (
              <button type="button" onClick={onRetry}>
                Try again
              </button>
            ) : null}
          </p>
        ) : loading ? (
          <p className="fr-empty">Loading products…</p>
        ) : visible.length ? (
          <div className="fr-grid">
            {visible.map((product) => (
              <FormrestCard key={product.handle} product={product} currency={brand.currency} />
            ))}
          </div>
        ) : (
          <p className="fr-empty">No products found</p>
        )}
      </section>
    </main>
  );
}
