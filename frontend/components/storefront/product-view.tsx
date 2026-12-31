"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { friendlyStoreError } from "@/lib/storefront/errors";
import { ProductCard } from "./product-card";
import { ProductGallery } from "./product-gallery";
import { productPageCta, productTypeChip } from "@/lib/storefront/product-type";
import { ProductReviews } from "./reviews";
import { QuantityStepper } from "./quantity-stepper";
import { Template2ProductView } from "./template2/product-view";
import { useStoreTemplate } from "@/lib/storefront/use-store-template";
import { parseStoreLook } from "@/lib/storefront/templates";
import { LookProductView } from "./looks/product";

function meaningfulVariants(product: StoreProduct) {
  return (product.product_variants ?? []).filter((variant) => variant.title && variant.title !== "Default Title");
}

export function ProductView(props: Parameters<typeof ClassicProductView>[0]) {
  const template = useStoreTemplate();
  const preview = useSearchParams().get("preview_template");
  const look = parseStoreLook(preview) || parseStoreLook(props.brand.store_look);
  if (look === "folio" || look === "akoko" || look === "campus") {
    return <LookProductView look={look} product={props.product} related={props.related} brand={props.brand} />;
  }
  if (template === "2") return <Template2ProductView {...props} />;
  return <ClassicProductView {...props} />;
}

function ClassicProductView({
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
  const storeHref = useStoreHref();
  const variants = product.product_variants ?? [];
  const [variant, setVariant] = useState<StoreVariant | null>(primaryVariant(product));
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [descOpen, setDescOpen] = useState(false);
  const [shareLabel, setShareLabel] = useState("Share");
  const [sticky, setSticky] = useState(false);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [dislikeCount, setDislikeCount] = useState(0);
  const [savedMediaIds, setSavedMediaIds] = useState<string[]>([]);
  const [reactError, setReactError] = useState("");
  const ctaRef = useRef<HTMLButtonElement>(null);
  const media = useMemo(() => {
    const all = sortedMedia(product);
    const current = variantImage(product, variant);
    if (!current?.src) return all;
    return [current, ...all.filter((item) => item.src !== current.src)];
  }, [product, variant]);
  const digital = Boolean(product.is_digital);
  const stock = digital ? null : variantStock(variant);
  const out = digital ? !variant : stock === 0 || !variant;
  const price = variant?.price ?? 0;
  const compare = variant?.compare_at_price ?? null;
  const onSale = Boolean(compare && compare > price);
  const percent = discountPercent(price, compare);
  const description = stripHtml(product.body_html);
  const longDescription = description.length > 180;
  const tuntun = (brand.store_look || "tuntun") === "tuntun";

  useEffect(() => {
    if (!descOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDescOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [descOpen]);
  const maxQty = digital || stock == null ? undefined : Math.max(0, stock);

  useEffect(() => {
    const node = ctaRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      setSticky(!entries[0]?.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [out]);

  useEffect(() => {
    if (!product.id) return;
    void storeFetch(`/api/shop/engagement?product_id=${product.id}`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setLiked(Boolean(json.liked));
        setDisliked(Boolean(json.disliked));
        setSaved(Boolean(json.saved));
        setLikeCount(Number(json.like_count || 0));
        setDislikeCount(Number(json.dislike_count || 0));
        setSavedMediaIds(json.saved_media_ids ?? []);
      })
      .catch(() => undefined);
  }, [pathname, product.id]);

  function applyEngagement(json: {
    liked?: boolean;
    disliked?: boolean;
    saved?: boolean;
    like_count?: number;
    dislike_count?: number;
    saved_media_ids?: string[];
  }) {
    setLiked(Boolean(json.liked));
    setDisliked(Boolean(json.disliked));
    setSaved(Boolean(json.saved));
    setLikeCount(Number(json.like_count || 0));
    setDislikeCount(Number(json.dislike_count || 0));
    setSavedMediaIds(json.saved_media_ids ?? []);
  }

  async function engage(action: "like" | "dislike" | "save_product" | "save_media", extra?: { media_id?: string }) {
    if (!product.id) return;
    setReactError("");
    const res = await storeFetch(
      "/api/shop/engagement",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, product_id: product.id, ...extra }),
      },
      pathname,
    );
    const json = await res.json();
    if (!res.ok) {
      setReactError(friendlyStoreError(json.error, "Couldn’t save that. Please try again."));
      return;
    }
    applyEngagement(json);
  }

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
      <ProductGallery
        media={media}
        title={product.title}
        savedMediaIds={savedMediaIds}
        onToggleSaveMedia={(mediaId) => void engage("save_media", { media_id: mediaId })}
      />
      <h1 className="sf-title">{product.title}</h1>
      {productTypeChip(product) ? <p className="sf-card-type">{productTypeChip(product)}</p> : null}
      {digital ? <p className="sf-meta">Digital download · unlocks after payment</p> : null}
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
      {!out ? <QuantityStepper value={qty} max={maxQty} onChange={setQty} /> : null}
      <button ref={ctaRef} type="button" className="sf-cta" disabled={out || adding} onClick={() => void addToCart()}>
        {out ? "Out of Stock" : adding ? "Adding…" : productPageCta(product)}
      </button>
      <p className="sf-meta">
        {out
          ? "Out of stock"
          : digital
            ? product.digital_filename
              ? `File: ${product.digital_filename}`
              : "Instant download after payment"
            : stock == null
              ? "In stock"
              : stock <= 5
                ? `Only ${stock} left`
                : "In stock"}
      </p>
      <p className="sf-meta">
        {digital ? "No shipping — you’ll get a download link once this order is paid." : "Delivery arranged after you place your order."}
      </p>
      <div className="sf-actions-row sf-actions-row-4">
        <button
          type="button"
          className={`sf-btn-secondary${liked ? " is-on" : ""}`}
          onClick={() => void engage("like")}
          aria-pressed={liked}
          aria-label={liked ? "Remove like" : "Like"}
        >
          {liked ? "❤️" : "🤍"} {likeCount}
        </button>
        <button
          type="button"
          className={`sf-btn-secondary${disliked ? " is-on" : ""}`}
          onClick={() => void engage("dislike")}
          aria-pressed={disliked}
          aria-label={disliked ? "Remove thumbs down" : "Thumbs down"}
        >
          👎 {dislikeCount}
        </button>
        <button
          type="button"
          className={`sf-btn-secondary${saved ? " is-on" : ""}`}
          onClick={() => void engage("save_product")}
          aria-pressed={saved}
        >
          {saved ? "Saved" : "Save"}
        </button>
        <button type="button" className="sf-btn-secondary" onClick={() => void share()} aria-label="Share">
          {shareLabel}
        </button>
      </div>
      {reactError ? <p className="sf-notice" role="status">{reactError}</p> : null}
      {description && tuntun ? (
        <button type="button" className="sf-desc-open" onClick={() => setDescOpen(true)}>
          <span>Description</span>
          <span className="sf-desc-preview">{description}</span>
        </button>
      ) : description ? (
        <div>
          <p className={`sf-desc${expanded || !longDescription ? "" : " is-collapsed"}`}>{description}</p>
          {longDescription ? (
            <button type="button" className="sf-link" onClick={() => setExpanded((value) => !value)}>
              {expanded ? "Read less" : "Read more"}
            </button>
          ) : null}
        </div>
      ) : null}
      {descOpen && description ? (
        <div className="sf-desc-layer">
          <button type="button" className="sf-desc-scrim" aria-label="Close description" onClick={() => setDescOpen(false)} />
          <section className="sf-desc-sheet" role="dialog" aria-modal="true" aria-label="Description">
            <div className="sf-desc-sheet-head">
              <h2>Description</h2>
              <button type="button" className="sf-desc-close" onClick={() => setDescOpen(false)}>
                Close
              </button>
            </div>
            <p className="sf-desc-sheet-body">{description}</p>
          </section>
        </div>
      ) : null}
      {product.id ? <ProductReviews productId={product.id} /> : null}
      {related.length ? (
        <section>
          <h2 className="sf-title" style={{ fontSize: 16 }}>
            Related products
          </h2>
          <div className="sf-related">
            {related
              .filter((item) => sortedMedia(item).length)
              .slice(0, 4)
              .map((item) => (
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
