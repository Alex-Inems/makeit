"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductImage } from "@/components/storefront/placeholder";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { emptySaved } from "@/lib/storefront/empty";
import type { StoreProduct } from "@/lib/storefront/model";

type SavedMedia = {
  media_id: string;
  product_id: string;
  product_media?: { id?: string; src?: string; alt?: string } | Array<{ id?: string; src?: string; alt?: string }> | null;
  products?: { handle?: string; title?: string } | Array<{ handle?: string; title?: string }> | null;
};

export default function SavedPage() {
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [media, setMedia] = useState<SavedMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState("NGN");

  useEffect(() => {
    void Promise.all([
      storeFetch("/api/shop/engagement", undefined, pathname).then((res) => res.json()),
      storeFetch("/api/shop/catalog", undefined, pathname).then((res) => res.json()),
    ])
      .then(([engagement, catalog]) => {
        setProducts((engagement.products ?? []) as StoreProduct[]);
        setMedia((engagement.media ?? []) as SavedMedia[]);
        if (catalog.shop?.currency) setCurrency(catalog.shop.currency);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [pathname]);

  function mediaRow(row: SavedMedia) {
    const value = Array.isArray(row.product_media) ? row.product_media[0] : row.product_media;
    return value;
  }

  return (
    <main className="sf-page">
      <h1 className="sf-title">Saved</h1>
      {!loading && !products.length && !media.length ? (
        <div className="sf-empty sf-empty-art">
          <img src={emptySaved.image} alt="" width="640" height="640" />
          <p>{emptySaved.title}</p>
          <Link href={storeHref("/", pathname)} className="sf-link sf-empty-go">
            {emptySaved.action}
          </Link>
        </div>
      ) : null}

      {products.length ? (
        <section className="sf-saved-section">
          <h2 className="sf-section-title">Products</h2>
          <div className="sf-grid">
            {products.map((product, index) => (
              <ProductCard key={product.id || product.handle} product={product} currency={currency} eager={index < 4} />
            ))}
          </div>
        </section>
      ) : null}

      {media.length ? (
        <section className="sf-saved-section">
          <h2 className="sf-section-title">Images</h2>
          <div className="sf-saved-media">
            {media.map((row) => {
              const item = mediaRow(row);
              if (!item?.src) return null;
              const linked = Array.isArray(row.products) ? row.products[0] : row.products;
              const product = products.find((p) => p.id === row.product_id);
              const handle = linked?.handle || product?.handle;
              const href = handle ? storeHref(`/products/${handle}`, pathname) : storeHref("/", pathname);
              return (
                <Link key={row.media_id} href={href} className="sf-saved-media-card">
                  <ProductImage src={item.src} alt={item.alt || linked?.title || "Saved image"} lazy />
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </main>
  );
}
