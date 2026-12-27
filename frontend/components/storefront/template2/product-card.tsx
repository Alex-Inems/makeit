"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { discountPercent, formatMoney } from "@/lib/shop/money";
import { primaryVariant, productPurchasable, sortedMedia, type StoreProduct } from "@/lib/storefront/model";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { gridImageSrc } from "@/lib/storefront/images";
import { productTypeChip } from "@/lib/storefront/product-type";
import { ProductImage } from "../placeholder";
import { StoreGlyph } from "../icons";

function cartCount(lines: Array<{ quantity?: number }>) {
  return lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
}

function meaningfulVariants(product: StoreProduct) {
  return (product.product_variants ?? []).filter((variant) => variant.title && variant.title !== "Default Title");
}

export function ProductCard({
  product,
  currency = "NGN",
  eager = false,
  saved = false,
}: {
  product: StoreProduct;
  currency?: string;
  eager?: boolean;
  saved?: boolean;
}) {
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [isSaved, setIsSaved] = useState(saved);

  useEffect(() => {
    setIsSaved(saved);
  }, [saved]);
  const variant = primaryVariant(product);
  const price = variant?.price ?? 0;
  const compare = variant?.compare_at_price ?? null;
  const media = sortedMedia(product)[0];
  if (!media?.src) return null;
  const onSale = Boolean(compare && compare > price);
  const off = onSale ? discountPercent(price, compare) : 0;
  const inStock = productPurchasable(product);
  const alt = media?.alt || product.title;
  const href = storeHref(`/products/${product.handle}`, pathname);
  const typeChip = productTypeChip(product);
  const needsChoice = meaningfulVariants(product).length > 1;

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

  async function toggleSave(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!product.id) return;
    const res = await storeFetch(
      "/api/shop/engagement",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_product", product_id: product.id }),
      },
      pathname,
    );
    const json = await res.json();
    if (res.ok) setIsSaved(Boolean(json.saved));
  }

  return (
    <article className="sf-card sf-shop-card">
      <div className="sf-card-media">
        <Link href={href} className="sf-card-link" aria-label={product.title}>
          {onSale ? <span className="sf-badge">{off ? `-${off}%` : "Sale"}</span> : null}
          {!inStock ? <span className="sf-badge sf-badge-muted">Out of stock</span> : null}
          <ProductImage src={gridImageSrc(media.src)} fallback={media.src} alt={alt} lazy={!eager} priority={eager} />
        </Link>
        <button
          type="button"
          className={`sf-shop-heart${isSaved ? " is-on" : ""}`}
          aria-label={isSaved ? `Remove ${product.title} from saved` : `Save ${product.title}`}
          aria-pressed={isSaved}
          onClick={(event) => void toggleSave(event)}
        >
          <HeartIcon filled={isSaved} />
        </button>
      </div>
      <Link href={href} className="sf-card-link">
        {typeChip ? <p className="sf-card-type">{typeChip}</p> : null}
        <p className="sf-card-name">{product.title}</p>
        <p className={`sf-price${onSale ? " sf-price-sale" : ""}`}>
          {formatMoney(price, currency)}
          {onSale ? <span className="sf-compare">{formatMoney(compare as number, currency)}</span> : null}
        </p>
      </Link>
      {inStock && variant?.id ? (
        needsChoice ? (
          <Link href={href} className="sf-shop-go" aria-label={`View ${product.title}`}>
            <ArrowIcon />
          </Link>
        ) : (
          <button
            type="button"
            className="sf-shop-go"
            onClick={(event) => void add(event)}
            disabled={adding}
            aria-label={added ? `${product.title} added` : `Add ${product.title} to cart`}
          >
            {added ? <CheckIcon /> : <ArrowIcon />}
          </button>
        )
      ) : (
        <span className="sf-shop-go is-disabled" aria-hidden="true">
          <ArrowIcon />
        </span>
      )}
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="sf-card sf-shop-card" aria-hidden="true">
      <div className="sf-skel sf-skel-media" />
      <div className="sf-skel sf-skel-line" />
      <div className="sf-skel sf-skel-price" />
    </div>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return <StoreGlyph name={filled ? "heartFill" : "heart"} size={16} />;
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M7 17 17 7" />
      <path d="M9 7h8v8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M5 12.5 10 17l9-10" />
    </svg>
  );
}
