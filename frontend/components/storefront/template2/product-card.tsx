"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { discountPercent, formatMoney } from "@/lib/shop/money";
import { imageMedia, primaryVariant, productPurchasable, type StoreProduct } from "@/lib/storefront/model";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { prefersReducedMotion } from "@/lib/storefront/defaults";
import { gridImageSrc } from "@/lib/storefront/images";
import { productTypeChip } from "@/lib/storefront/product-type";
import { ProductImage } from "../placeholder";
import { StoreGlyph } from "../icons";

function cartCount(lines: Array<{ quantity?: number }>) {
  return lines.reduce((sum, line) => sum + Number(line.quantity || 0), 0);
}

const OPTION_KEYS = ["option1", "option2", "option3"] as const;

function optionGroups(product: StoreProduct) {
  const named = (product.product_options ?? [])
    .map((option, index) => ({
      name: option.name,
      key: OPTION_KEYS[index],
      values: (option.product_option_values ?? []).map((item) => item.value).filter(Boolean) as string[],
    }))
    .filter((group) => group.key && group.values.length > 1);
  if (named.length) return named;
  return OPTION_KEYS.map((key, index) => {
    const values = [...new Set((product.product_variants ?? []).map((item) => item[key]).filter((value) => value && value !== "Default Title"))] as string[];
    return { name: index === 1 ? "Size" : "Option", key, values };
  }).filter((group) => group.values.length > 1);
}

function sizeChips(values: string[]) {
  const heads = values.map((value) => value.split(/\s*\/\s*/)[0]?.trim() || value).filter(Boolean);
  const unique = [...new Set(heads)];
  return (unique.length > 1 && unique.length < values.length ? unique : values).slice(0, 6);
}

function fullChoice(values: string[], label: string) {
  return values.find((value) => value === label || value.startsWith(`${label} /`) || value.startsWith(`${label}/`)) || label;
}

function matchVariant(product: StoreProduct, selected: Record<string, string>) {
  return (
    (product.product_variants ?? []).find((variant) =>
      OPTION_KEYS.every((key) => !selected[key] || variant[key] === selected[key]),
    ) || null
  );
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
  const photos = imageMedia(product).filter((item): item is typeof item & { src: string } => Boolean(item.src));
  const [frame, setFrame] = useState(0);
  const groups = optionGroups(product);
  const choice = groups.find((group) => /size/i.test(group.name)) || groups[0];
  const [selected, setSelected] = useState<Record<string, string>>(() => {
    const first = primaryVariant(product);
    return { option1: first?.option1 || "", option2: first?.option2 || "", option3: first?.option3 || "" };
  });
  const variant = matchVariant(product, selected) || primaryVariant(product);
  useEffect(() => {
    if (photos.length < 2 || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % photos.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [photos.length]);
  const price = variant?.price ?? 0;
  const compare = variant?.compare_at_price ?? null;
  const media = photos[0];
  if (!media?.src) return null;
  const onSale = Boolean(compare && compare > price);
  const off = onSale ? discountPercent(price, compare) : 0;
  const inStock = productPurchasable(product);
  const href = storeHref(`/products/${product.handle}`, pathname);
  const typeChip = productTypeChip(product);

  function choose(key: (typeof OPTION_KEYS)[number], value: string) {
    const next = { ...selected, [key]: value };
    setSelected(next);
    setAdded(false);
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
      {choice ? (
        <div className="sf-shop-sizes" role="listbox" aria-label={choice.name}>
          {sizeChips(choice.values).map((value) => {
            const current = variant?.[choice.key] || selected[choice.key] || "";
            const on = current === value || current.startsWith(`${value} /`) || current.startsWith(`${value}/`);
            return (
              <button key={value} type="button" role="option" aria-selected={on} className={on ? "is-on" : ""} onClick={() => choose(choice.key, fullChoice(choice.values, value))}>
                {value}
              </button>
            );
          })}
        </div>
      ) : null}
      {inStock && variant?.id ? (
        <button
          type="button"
          className="sf-shop-go"
          onClick={(event) => void add(event)}
          disabled={adding}
          aria-label={added ? `${product.title} added` : `Add ${product.title} to cart`}
        >
          {added ? <CheckIcon /> : <CartPlusIcon />}
        </button>
      ) : (
        <span className="sf-shop-go is-disabled" aria-hidden="true">
          <CartPlusIcon />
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

function CartPlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M6 7h15l-1.5 8.5a1 1 0 0 1-1 .8H8.2a1 1 0 0 1-1-.8L5.2 4.5H3" />
      <path d="M9 20.5a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6ZM17 20.5a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6Z" />
      <path d="M12 8.5v5M9.5 11h5" />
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
