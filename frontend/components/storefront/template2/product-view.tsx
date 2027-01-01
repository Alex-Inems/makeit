"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formatMoney } from "@/lib/shop/money";
import {
  primaryVariant,
  productStock,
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
import { ProductGallery } from "../product-gallery";
import { productPageCta, productTypeChip } from "@/lib/storefront/product-type";
import { ProductReviews } from "../reviews";
import { QuantityStepper } from "../quantity-stepper";
import { StoreGlyph } from "../icons";

const COLOR_HEX: Record<string, string> = {
  black: "#111827",
  white: "#f8fafc",
  silver: "#c0c4cc",
  gray: "#9ca3af",
  grey: "#9ca3af",
  gold: "#d4a017",
  blue: "#2563eb",
  navy: "#1e3a8a",
  red: "#dc2626",
  green: "#16a34a",
  orange: "#f97316",
  pink: "#ec4899",
  purple: "#7c3aed",
  yellow: "#eab308",
  brown: "#92400e",
  beige: "#e7d3b0",
};

function isCombined(product: StoreProduct) {
  const values = [...new Set((product.product_variants ?? []).map((item) => item.option1).filter(Boolean))] as string[];
  return values.length > 1 && values.every((value) => value !== "Default Title" && /\s\/\s/.test(value));
}

function optionGroups(product: StoreProduct) {
  if (isCombined(product)) {
    const values = [...new Set((product.product_variants ?? []).map((item) => item.option1).filter(Boolean))] as string[];
    const parts = values.map((value) => value.split(/\s*\/\s*/).map((part) => part.trim()));
    return [
      { name: "Size", values: [...new Set(parts.map((part) => part[0]).filter(Boolean))], key: "option1" as const },
      { name: "Color", values: [...new Set(parts.map((part) => part[1]).filter(Boolean))], key: "option2" as const },
    ].filter((group) => group.values.length);
  }
  const options = (product.product_options ?? [])
    .slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((option, index) => ({
      name: option.name,
      values: (option.product_option_values ?? [])
        .slice()
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map((item) => item.value)
        .filter(Boolean),
      key: (["option1", "option2", "option3"] as const)[index],
    }))
    .filter((option) => option.values.length && option.key);
  if (options.length) return options;
  const variants = product.product_variants ?? [];
  const values = [...new Set(variants.map((item) => item.option1).filter(Boolean))] as string[];
  if (!values.length || (values.length === 1 && values[0] === "Default Title")) return [];
  return [{ name: "Option", values, key: "option1" as const }];
}

function variantValue(variant: StoreVariant | null, key: "option1" | "option2" | "option3", combined = false) {
  if (!combined) return variant?.[key] || "";
  const [size, color] = String(variant?.option1 || "").split(/\s*\/\s*/);
  return key === "option2" ? color || "" : size || "";
}

function findVariant(product: StoreProduct, selected: Record<string, string>) {
  const variants = product.product_variants ?? [];
  if (isCombined(product)) {
    return (
      variants.find((variant) => {
        const [size, color] = String(variant.option1 || "").split(/\s*\/\s*/);
        const sizeOk = !selected.option1 || size === selected.option1;
        const colorOk = !selected.option2 || color === selected.option2;
        return sizeOk && colorOk;
      }) ?? primaryVariant(product)
    );
  }
  return (
    variants.find((variant) =>
      (["option1", "option2", "option3"] as const).every((key) => !selected[key] || variant[key] === selected[key]),
    ) ?? primaryVariant(product)
  );
}

function isColorName(name: string) {
  return /colou?r/i.test(name);
}

export function Template2ProductView({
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
  const previewing = Boolean(useSearchParams().get("preview_template"));
  const storeHref = useStoreHref();
  const groups = useMemo(() => optionGroups(product), [product]);
  const combined = useMemo(() => isCombined(product), [product]);
  const [variant, setVariant] = useState<StoreVariant | null>(primaryVariant(product));
  const [selected, setSelected] = useState<Record<string, string>>(() => {
    const current = primaryVariant(product);
    if (isCombined(product)) {
      const [size, color] = String(current?.option1 || "").split(/\s*\/\s*/);
      return { option1: size || "", option2: color || "", option3: "" };
    }
    return {
      option1: current?.option1 || "",
      option2: current?.option2 || "",
      option3: current?.option3 || "",
    };
  });
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savedMediaIds, setSavedMediaIds] = useState<string[]>([]);
  const [reactError, setReactError] = useState("");
  const media = useMemo(() => {
    const all = sortedMedia(product);
    const current = variantImage(product, variant);
    if (!current?.src) return all;
    return [current, ...all.filter((item) => item.src !== current.src)];
  }, [product, variant]);
  const digital = Boolean(product.is_digital);
  const stock = digital ? null : variantStock(variant);
  const totalStock = digital ? null : productStock(product);
  const out = digital ? !variant : stock === 0 || !variant;
  const price = variant?.price ?? 0;
  const description = stripHtml(product.body_html);
  const longDescription = description.length > 160;
  const maxQty = digital || stock == null ? undefined : Math.max(0, stock);
  const stockLabel = digital
    ? "Digital download"
    : totalStock == null
      ? "In stock"
      : `${totalStock} in stock`;

  useEffect(() => {
    if (!product.id) return;
    void storeFetch(`/api/shop/engagement?product_id=${product.id}`, undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setSaved(Boolean(json.saved));
        setSavedMediaIds(json.saved_media_ids ?? []);
      })
      .catch(() => undefined);
  }, [pathname, product.id]);

  async function engage(action: "save_product" | "save_media", extra?: { media_id?: string }) {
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
    setSaved(Boolean(json.saved));
    setSavedMediaIds(json.saved_media_ids ?? []);
  }

  function choose(key: "option1" | "option2" | "option3", value: string) {
    const next = { ...selected, [key]: value };
    setSelected(next);
    const match = findVariant(product, next);
    setVariant(match);
    const nextStock = variantStock(match);
    if (nextStock != null) setQty((current) => Math.min(Math.max(1, current), Math.max(1, nextStock)));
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

  return (
    <main className="sf-page sf-product sf-details">
      <header className="sf-look-bar">
        <button
          type="button"
          className="sf-look-back"
          aria-label="Back"
          onClick={() => {
            if (previewing) router.push(storeHref("/", pathname));
            else router.back();
          }}
        >
          <BackIcon />
        </button>
        <h1>Details</h1>
        <button
          type="button"
          className={`sf-look-heart${saved ? " is-on" : ""}`}
          aria-label={saved ? "Remove from saved" : "Save product"}
          aria-pressed={saved}
          onClick={() => void engage("save_product")}
        >
          <HeartIcon filled={saved} />
        </button>
      </header>

      <div className="sf-details-layout">
      <ProductGallery
        media={media}
        title={product.title}
        savedMediaIds={savedMediaIds}
        onToggleSaveMedia={(mediaId) => void engage("save_media", { media_id: mediaId })}
      />

      <div className="sf-details-copy">
      <h2 className="sf-details-title">{product.title}</h2>
      {productTypeChip(product) ? <p className="sf-card-type">{productTypeChip(product)}</p> : null}
      <p className="sf-details-stock">{stockLabel}</p>
      {description ? (
        <p className="sf-details-desc">
          {expanded || !longDescription ? description : `${description.slice(0, 160).trim()} `}
          {longDescription ? (
            <button type="button" className="sf-details-more" onClick={() => setExpanded((value) => !value)}>
              {expanded ? "See less" : "See more.."}
            </button>
          ) : null}
        </p>
      ) : null}

      {groups.length ? (
        <div className="sf-details-options">
          {groups.map((group) => (
            <div key={group.key} className="sf-details-option">
              <p>{group.name}</p>
              {isColorName(group.name) ? (
                <div className="sf-details-swatches">
                  {group.values.map((value) => {
                    const hex = COLOR_HEX[value.trim().toLowerCase()];
                    const on = variantValue(variant, group.key, combined) === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={`sf-details-swatch${on ? " is-on" : ""}${hex ? "" : " is-label"}`}
                        style={hex ? { background: hex } : undefined}
                        aria-label={value}
                        aria-pressed={on}
                        onClick={() => choose(group.key, value)}
                      >
                        {hex ? null : value}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="sf-details-chips">
                  {group.values.map((value) => {
                    const on = variantValue(variant, group.key, combined) === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        className={`sf-details-chip${on ? " is-on" : ""}`}
                        aria-pressed={on}
                        onClick={() => choose(group.key, value)}
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : null}

      <div className="sf-details-buy">
        <div>
          <p className="sf-details-label">Total Price</p>
          <p className="sf-details-price">{formatMoney(price, brand.currency)}</p>
        </div>
        {!out ? <QuantityStepper value={qty} max={maxQty} onChange={setQty} tone="shop" /> : <p className="sf-meta">Out of stock</p>}
      </div>

      {reactError ? (
        <p className="sf-notice" role="status">
          {reactError}
        </p>
      ) : null}

      <button type="button" className="sf-cta sf-details-cta" disabled={out || adding} onClick={() => void addToCart()}>
        {out ? "Out of Stock" : adding ? "Adding…" : productPageCta(product)}
      </button>
      </div>
      </div>

      {product.id ? <ProductReviews productId={product.id} /> : null}
      {related.length ? (
        <section>
          <h2 className="sf-title" style={{ fontSize: 16 }}>
            Similar products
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
      <p className="sf-sr-only">
        <Link href={storeHref("/", pathname)}>Back to shop</Link>
      </p>
    </main>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M15 5 8 12l7 7" />
    </svg>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return <StoreGlyph name={filled ? "heartFill" : "heart"} size={18} />;
}
