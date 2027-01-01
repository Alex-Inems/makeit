"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { discountPercent, formatMoney } from "@/lib/shop/money";
import { primaryVariant, productPurchasable, sortedMedia, type StoreProduct } from "@/lib/storefront/model";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { prefersReducedMotion } from "@/lib/storefront/defaults";
import { gridImageSrc } from "@/lib/storefront/images";
import { productCardCta, productTypeChip } from "@/lib/storefront/product-type";
import { ProductImage } from "./placeholder";

function cartCount(lines: Array<{ quantity?: number }>) {
  return lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
}

export function ProductCard({
  product,
  currency = "NGN",
  eager = false,
  onOpen,
}: {
  product: StoreProduct;
  currency?: string;
  eager?: boolean;
  onOpen?: (product: StoreProduct) => void;
}) {
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const variant = primaryVariant(product);
  const price = variant?.price ?? 0;
  const compare = variant?.compare_at_price ?? null;
  const photos = sortedMedia(product).filter((item): item is typeof item & { src: string } => Boolean(item.src));
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (photos.length < 2 || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % photos.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [photos.length]);
  const media = photos[0];
  if (!media?.src) return null;
  const onSale = Boolean(compare && compare > price);
  const off = onSale ? discountPercent(price, compare) : 0;
  const inStock = productPurchasable(product);
  const alt = media?.alt || product.title;
  const typeChip = productTypeChip(product);
  const cta = productCardCta(product);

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
      <Link
        href={storeHref(`/products/${product.handle}`, pathname)}
        className="sf-card-link"
        onClick={(event) => {
          if (!onOpen) return;
          event.preventDefault();
          onOpen(product);
        }}
      >
        <div className="sf-card-media">
          {onSale ? <span className="sf-badge">{off ? `-${off}%` : "Sale"}</span> : null}
          {!inStock ? <span className="sf-badge sf-badge-muted">Out of stock</span> : null}
          <div className="sf-card-reel" style={{ transform: `translateX(-${frame * 100}%)` }}>
            {photos.map((photo, index) => (
              <ProductImage
                key={`${photo.src}-${index}`}
                src={gridImageSrc(photo.src)}
                fallback={photo.src}
                alt={photo.alt || product.title}
                lazy={!eager || index > 0}
                priority={eager && index === 0}
              />
            ))}
          </div>
        </div>
        {typeChip ? <p className="sf-card-type">{typeChip}</p> : null}
        <p className="sf-card-name">{product.title}</p>
        <p className={`sf-price${onSale ? " sf-price-sale" : ""}`}>
          {formatMoney(price, currency)}
          {onSale ? <span className="sf-compare">{formatMoney(compare as number, currency)}</span> : null}
        </p>
      </Link>
      {inStock && variant?.id ? (
        <button type="button" className="sf-card-add" onClick={(event) => void add(event)} disabled={adding}>
          {adding ? "Adding…" : added ? "Added" : cta}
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
