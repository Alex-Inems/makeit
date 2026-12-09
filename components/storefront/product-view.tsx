"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { discountPercent, formatMoney } from "@/lib/shop/money";
import {
  primaryVariant,
  sortedMedia,
  stripHtml,
  variantImage,
  variantStock,
  type StoreBrand,
  type StoreProduct,
  type StoreVariant,
} from "@/lib/storefront/model";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { ProductCard } from "./product-card";
import { ProductImage, ProductPlaceholder } from "./placeholder";
import { QuantityStepper } from "./quantity-stepper";

function meaningfulVariants(product: StoreProduct) {
  return (product.product_variants ?? []).filter((variant) => variant.title && variant.title !== "Default Title");
}

export function ProductView({
  product,
  related,
  brand,
}: {
  product: StoreProduct;
  related: StoreProduct[];
  brand: StoreBrand;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const variants = product.product_variants ?? [];
  const [variant, setVariant] = useState<StoreVariant | null>(primaryVariant(product));
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [shareLabel, setShareLabel] = useState("Share");
  const [sticky, setSticky] = useState(false);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const media = useMemo(() => {
    const all = sortedMedia(product);
    const current = variantImage(product, variant);
    if (!current?.src) return all;
    return [current, ...all.filter((item) => item.src !== current.src)];
  }, [product, variant]);
  const stock = variantStock(variant);
  const out = stock === 0 || !variant;
  const price = variant?.price ?? 0;
  const compare = variant?.compare_at_price ?? null;
  const onSale = Boolean(compare && compare > price);
  const percent = discountPercent(price, compare);
  const description = stripHtml(product.body_html);
  const longDescription = description.length > 180;
  const maxQty = stock == null ? undefined : Math.max(0, stock);

  useEffect(() => {
    const node = ctaRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      setSticky(!entries[0]?.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [out]);

  async function addToCart() {
    if (!variant?.id || out) return;
    setAdding(true);
    await storeFetch(
      "/api/shop/cart",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: variant.id, quantity: qty }),
      },
      pathname,
    );
    setAdding(false);
    router.push(storeHref("/cart", pathname));
  }

  async function share() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, url });
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareLabel("Link copied");
      setTimeout(() => setShareLabel("Share"), 1600);
    } catch {
      setShareLabel("Copy the page link");
    }
  }

  return (
    <main className="sf-page sf-product">
      <div className="sf-gallery" aria-label="Product images">
        {media.length ? (
          media.map((item, index) => (
            <div className="sf-gallery-slide" key={`${item.src}-${index}`}>
              <ProductImage src={item.src} alt={item.alt || product.title} lazy={index > 0} priority={index === 0} />
            </div>
          ))
        ) : (
          <div className="sf-gallery-slide">
            <ProductPlaceholder label="Product image placeholder" />
          </div>
        )}
      </div>
      <h1 className="sf-title">{product.title}</h1>
      <p className={`sf-price${onSale ? " sf-price-sale" : ""}`}>
        {formatMoney(price, brand.currency)}
        {onSale ? <span className="sf-compare">{formatMoney(compare as number, brand.currency)}</span> : null}
        {percent ? <span className="sf-discount">{percent}% off</span> : null}
      </p>
      {meaningfulVariants(product).length ? (
        <div>
          <p className="sf-meta">Options</p>
          <div className="sf-variants">
            {variants.map((item) => (
              <button
                key={item.id || item.title || JSON.stringify(item)}
                type="button"
                className={`sf-variant${item.id === variant?.id ? " is-selected" : ""}`}
                onClick={() => {
                  setVariant(item);
                  const nextStock = variantStock(item);
                  if (nextStock != null) setQty((current) => Math.min(Math.max(1, current), Math.max(1, nextStock)));
                }}
              >
                {item.title || [item.option1, item.option2, item.option3].filter(Boolean).join(" / ")}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {!out ? (
        <QuantityStepper value={qty} max={maxQty} onChange={setQty} />
      ) : null}
      <button
        ref={ctaRef}
        type="button"
        className="sf-cta"
        disabled={out || adding}
        onClick={() => void addToCart()}
      >
        {out ? "Out of Stock" : adding ? "Adding…" : "Add to Cart"}
      </button>
      <p className="sf-meta">{out ? "Out of stock" : stock == null ? "In stock" : stock <= 5 ? `Only ${stock} left` : "In stock"}</p>
      <p className="sf-meta">Delivery arranged after you place your order.</p>
      <button type="button" className="sf-btn-secondary" onClick={() => void share()} aria-label="Share">
        {shareLabel}
      </button>
      {description ? (
        <div>
          <p className={`sf-desc${expanded || !longDescription ? "" : " is-collapsed"}`}>{description}</p>
          {longDescription ? (
            <button type="button" className="sf-link" onClick={() => setExpanded((value) => !value)}>
              {expanded ? "Read less" : "Read more"}
            </button>
          ) : null}
        </div>
      ) : null}
      {related.length ? (
        <section>
          <h2 className="sf-title" style={{ fontSize: 16 }}>
            Related products
          </h2>
          <div className="sf-related">
            {related.filter((item) => sortedMedia(item).length).slice(0, 4).map((item) => (
              <ProductCard key={item.handle} product={item} currency={brand.currency} />
            ))}
          </div>
        </section>
      ) : null}
      {sticky ? (
        <div className="sf-sticky-cta">
          <div>
            <p className="sf-price" style={{ margin: 0 }}>
              {formatMoney(price, brand.currency)}
            </p>
          </div>
          <button type="button" className="sf-cta" disabled={out || adding} onClick={() => void addToCart()}>
            {out ? "Out of Stock" : adding ? "Adding…" : "Add to Cart"}
          </button>
        </div>
      ) : null}
    </main>
  );
}
