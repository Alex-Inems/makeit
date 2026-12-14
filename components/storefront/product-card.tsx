"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { discountPercent, formatMoney } from "@/lib/shop/money";
import { primaryVariant, productPurchasable, sortedMedia, type StoreProduct } from "@/lib/storefront/model";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { ProductImage } from "./placeholder";

function cartCount(lines: Array<{ quantity?: number }>) {
  return lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
}

export function ProductCard({
  product,
  currency = "NGN",
  eager = false,
}: {
  product: StoreProduct;
  currency?: string;
  eager?: boolean;
}) {
  const pathname = usePathname();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const variant = primaryVariant(product);
  const price = variant?.price ?? 0;
  const compare = variant?.compare_at_price ?? null;
  const media = sortedMedia(product)[0];
  if (!media?.src) return null;
  const onSale = Boolean(compare && compare > price);
  const off = onSale ? discountPercent(price, compare) : 0;
  const inStock = productPurchasable(product);
  const alt = media?.alt || product.title;

  useEffect(() => {
    if (!product.id) return;
    void storeFetch(`/api/shop/engagement?product_id=${product.id}`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setLiked(Boolean(json.liked));
        setLikeCount(Number(json.like_count || 0));
      })
      .catch(() => undefined);
  }, [pathname, product.id]);

  async function like(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!product.id || liked) return;
    const res = await storeFetch(
      "/api/shop/engagement",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "like", product_id: product.id }),
      },
      pathname,
    );
    const json = await res.json();
    if (!res.ok) return;
    setLiked(Boolean(json.liked));
    setLikeCount(Number(json.like_count || 0));
  }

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
    <article className="sf-card">
      <Link href={storeHref(`/products/${product.handle}`, pathname)} className="sf-card-link">
        <div className="sf-card-media">
          {onSale ? <span className="sf-badge">{off ? `-${off}%` : "Sale"}</span> : null}
          {!inStock ? <span className="sf-badge sf-badge-muted">Out of stock</span> : null}
          <button
            type="button"
            className={`sf-card-heart${liked ? " is-on" : ""}`}
            aria-label={liked ? "Liked" : "Like"}
            aria-pressed={liked}
            disabled={liked}
            onClick={(event) => void like(event)}
          >
            {liked ? "❤️" : "🤍"}
          </button>
          <ProductImage src={media?.src} alt={alt} lazy={!eager} priority={eager} />
        </div>
        <p className="sf-card-name">{product.title}</p>
        <p className={`sf-price${onSale ? " sf-price-sale" : ""}`}>
          {formatMoney(price, currency)}
          {onSale ? <span className="sf-compare">{formatMoney(compare as number, currency)}</span> : null}
        </p>
        {likeCount > 0 ? <p className="sf-card-likes">❤️ {likeCount}</p> : null}
      </Link>
      {inStock && variant?.id ? (
        <button type="button" className="sf-card-add" onClick={(event) => void add(event)} disabled={adding}>
          {adding ? "Adding…" : added ? "Added" : "Add"}
        </button>
      ) : (
        <span className="sf-card-add is-disabled">Unavailable</span>
      )}
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="sf-card" aria-hidden="true">
      <div className="sf-skel sf-skel-media" />
      <div className="sf-skel sf-skel-line" />
      <div className="sf-skel sf-skel-price" />
    </div>
  );
}
