"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { formatMoney } from "@/lib/shop/money";
import { primaryVariant, sortedMedia, stripHtml, variantStock, type StoreProduct, type StoreVariant } from "@/lib/storefront/model";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { ProductCard } from "./product-card";
import { ProductImage } from "./placeholder";
import { QuantityStepper } from "./quantity-stepper";

const OPTION_KEYS = ["option1", "option2", "option3"] as const;

function optionGroups(product: StoreProduct) {
  const named = (product.product_options ?? [])
    .map((option, index) => ({
      name: option.name,
      key: OPTION_KEYS[index],
      values: (option.product_option_values ?? []).map((item) => item.value).filter(Boolean),
    }))
    .filter((group) => group.key && group.values.length);
  if (named.length) return named;
  const values = [...new Set((product.product_variants ?? []).map((item) => item.option1).filter(Boolean))] as string[];
  if (!values.length || (values.length === 1 && values[0] === "Default Title")) return [];
  return [{ name: "Option", key: "option1" as const, values }];
}

function matchVariant(product: StoreProduct, selected: Record<string, string>) {
  return (
    (product.product_variants ?? []).find((variant) =>
      OPTION_KEYS.every((key) => !selected[key] || variant[key] === selected[key]),
    ) || null
  );
}

export function ProductSheet({
  product,
  currency,
  onClose,
}: {
  product: StoreProduct;
  currency: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const [item, setItem] = useState(product);
  const [variant, setVariant] = useState<StoreVariant | null>(primaryVariant(product));
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [frame, setFrame] = useState(0);
  const [similar, setSimilar] = useState<StoreProduct[]>([]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancel = false;
    void storeFetch(`/api/shop/catalog?handle=${encodeURIComponent(product.handle)}`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (cancel || !json.product) return;
        const next = json.product as StoreProduct;
        setItem(next);
        setVariant(primaryVariant(next));
        setSimilar(Array.isArray(json.related) ? (json.related as StoreProduct[]) : []);
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [pathname, product.handle]);

  const photos = sortedMedia(item).filter((photo): photo is typeof photo & { src: string } => Boolean(photo.src));
  useEffect(() => {
    if (photos.length < 2) return;
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % photos.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [photos.length, item.handle]);
  const groups = optionGroups(item);
  const description = stripHtml(item.body_html);
  const price = variant?.price ?? 0;
  const stock = variantStock(variant);
  const out = stock === 0 || !variant;

  function choose(key: (typeof OPTION_KEYS)[number], value: string) {
    const selected = {
      option1: variant?.option1 || "",
      option2: variant?.option2 || "",
      option3: variant?.option3 || "",
      [key]: value,
    };
    const next = matchVariant(item, selected);
    setVariant(next);
    const nextStock = variantStock(next);
    if (nextStock != null) setQty((current) => Math.min(Math.max(1, current), Math.max(1, nextStock)));
  }

  async function addToCart() {
    if (!variant?.id || out || adding) return;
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
    onClose();
    router.push(storeHref("/cart", pathname));
  }

  return (
    <div className="sf-pick-layer">
      <button type="button" className="sf-pick-scrim" aria-label="Close product" onClick={onClose} />
      <section className="sf-pick-sheet" role="dialog" aria-modal="true" aria-label={item.title}>
        <div className="sf-pick-bar" aria-hidden="true">
          <span />
        </div>
        <button type="button" className="sf-pick-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
        <div className="sf-pick-body">
          <div className="sf-pick-photo">
            <div className="sf-card-reel" style={{ transform: `translateX(-${frame * 100}%)` }}>
              {photos.map((photo, index) => (
                <ProductImage key={`${photo.src}-${index}`} src={photo.src} alt={photo.alt || item.title} lazy={index > 0} priority={index === 0} />
              ))}
            </div>
          </div>
          <h2 className="sf-pick-title">{item.title}</h2>
          <p className="sf-pick-price">{formatMoney(price, currency)}</p>
          {groups.map((group) => (
            <div key={group.name} className="sf-pick-options" role="group" aria-label={group.name}>
              {group.values.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={variant?.[group.key] === value ? "is-on" : ""}
                  aria-pressed={variant?.[group.key] === value}
                  onClick={() => choose(group.key, value)}
                >
                  {value}
                </button>
              ))}
            </div>
          ))}
          {description ? <p className="sf-pick-copy">{description}</p> : null}
          {similar.length ? (
            <div className="sf-pick-similar">
              <h3>Similar products</h3>
              <div className="sf-related">
                {similar.slice(0, 4).map((entry) => (
                  <ProductCard key={entry.handle} product={entry} currency={currency} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div className="sf-pick-buy">
          <QuantityStepper value={qty} max={stock} disabled={out} onChange={setQty} />
          <button type="button" className="sf-cta" disabled={out || adding} onClick={() => void addToCart()}>
            {out ? "Out of stock" : adding ? "Adding…" : "Add to cart"}
          </button>
        </div>
      </section>
    </div>
  );
}
