import Link from "next/link";
import type { MarketCatalog, MarketProduct } from "@/lib/shop/market";

function ProductCard({ product }: { product: MarketProduct }) {
  return (
    <article className="ym-card">
      <a className="ym-card-link" href={product.href}>
        <span className="ym-card-photo">
          {product.off > 0 ? <span className="ym-off">-{product.off}%</span> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.image} alt="" />
        </span>
        <span className="ym-card-title">{product.title}</span>
        <span className="ym-price">
          {product.priceLabel}
          {product.compareLabel ? <s>{product.compareLabel}</s> : null}
        </span>
      </a>
      <a className="ym-store" href={product.storeHref}>
        {product.storeName}
      </a>
    </article>
  );
}

function matches(product: MarketProduct, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [product.title, product.category, product.storeName].some((value) => value.toLowerCase().includes(needle));
}

export function YangaMarket({
  catalog,
  query = "",
  category = "",
}: {
  catalog: MarketCatalog;
  query?: string;
  category?: string;
}) {
  const active = catalog.categories.find((item) => item.slug === category);
  const filtered = catalog.products.filter((product) => {
    if (active && product.categorySlug !== active.slug) return false;
    return matches(product, query);
  });
  const rails = active || query
    ? []
    : catalog.categories
        .map((item) => ({
          ...item,
          products: catalog.products.filter((product) => product.categorySlug === item.slug).slice(0, 8),
        }))
        .filter((item) => item.products.length);

  return (
    <div className="ym">
      <header className="ym-bar">
        <Link className="ym-logo" href="/market">
          Yanga <span>Market</span>
        </Link>
        <form className="ym-search" action="/market" method="get">
          <label className="ym-sr" htmlFor="ym-q">
            Search products
          </label>
          <input id="ym-q" name="q" defaultValue={query} placeholder="Search products, stores, categories" />
          <button type="submit">Search</button>
        </form>
        <Link className="ym-sell" href="/waitlist">
          Sell on Yanga
        </Link>
      </header>

      <div className="ym-wrap">
        <aside className="ym-side">
          <p>Categories</p>
          <nav aria-label="Categories">
            <Link href="/market" className={!active ? "is-on" : ""}>
              All products
            </Link>
            {catalog.categories.map((item) => (
              <Link key={item.slug} href={`/market/c/${item.slug}`} className={item.slug === category ? "is-on" : ""}>
                {item.name}
                <span>{item.count}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <main className="ym-main">
          <nav className="ym-pills" aria-label="Categories">
            <Link href="/market" className={!active ? "is-on" : ""}>
              All
            </Link>
            {catalog.categories.map((item) => (
              <Link key={item.slug} href={`/market/c/${item.slug}`} className={item.slug === category ? "is-on" : ""}>
                {item.name}
              </Link>
            ))}
          </nav>

          {active || query ? (
            <section>
              <header className="ym-head">
                <h1>{query ? `Results for “${query}”` : active?.name}</h1>
                <p>
                  {filtered.length} product{filtered.length === 1 ? "" : "s"}
                  {query && active ? ` in ${active.name}` : ""}. Open a product to pay in that store.
                </p>
              </header>
              {filtered.length ? (
                <div className="ym-grid">
                  {filtered.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <p className="ym-empty">Nothing matches yet. Try another word, or browse all products.</p>
              )}
            </section>
          ) : (
            <>
              <section className="ym-hero">
                <div>
                  <p>Every store on Yangaa</p>
                  <h1>Find it here. Pay in the store.</h1>
                  <span>Products stay with the shop that sells them. Choose one, open the store, and check out there.</span>
                </div>
              </section>

              {catalog.stores.length ? (
                <section className="ym-stores">
                  <header className="ym-head">
                    <h2>Stores</h2>
                  </header>
                  <div className="ym-store-row">
                    {catalog.stores.map((store) => (
                      <a key={store.id} href={store.href} className="ym-store-card">
                        <span className="ym-store-mark" aria-hidden="true">
                          {store.logo ? <img src={store.logo} alt="" /> : store.name.slice(0, 1)}
                        </span>
                        <span>
                          <strong>{store.name}</strong>
                          <small>
                            {store.count} product{store.count === 1 ? "" : "s"}
                            {store.city ? ` · ${store.city}` : ""}
                          </small>
                        </span>
                      </a>
                    ))}
                  </div>
                </section>
              ) : null}

              {rails.map((rail) => (
                <section key={rail.slug}>
                  <header className="ym-head">
                    <h2>{rail.name}</h2>
                    <Link href={`/market/c/${rail.slug}`}>See all</Link>
                  </header>
                  <div className="ym-grid">
                    {rail.products.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </section>
              ))}

              {!rails.length ? <p className="ym-empty">Stores will show here once they publish products.</p> : null}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
