"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { formatMoney } from "@/lib/shop/money";
import { storeFetch } from "@/lib/storefront/client";
import { primaryVariant, sortedMedia, variantStock, type StoreBrand, type StoreProduct } from "@/lib/storefront/model";
import { offerKind, productPageCta, productTypeChip } from "@/lib/storefront/product-type";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { ProductReviews } from "../reviews";
import { LookCard, overviewOf, tagValue } from "./kit";
import { campusVoice, campusWords } from "@/lib/storefront/campus-copy";
import { descriptionLines, productOutline } from "@/lib/storefront/outline";

const COPY = {
  campus: {
    prefix: "cp",
    facts: ["Number of lessons", "Access", "Billing interval"],
  },
} as const;

export function LookProductView({
  look,
  product,
  related,
  brand,
}: {
  look: "campus";
  product: StoreProduct;
  related: StoreProduct[];
  brand: StoreBrand;
}) {
  const copy = COPY[look];
  const router = useRouter();
  const pathname = usePathname();
  const href = useStoreHref();
  const variant = primaryVariant(product);
  const [adding, setAdding] = useState(false);
  const media = sortedMedia(product)[0];
  const digital = Boolean(product.is_digital) || look === "campus";
  const stock = digital ? null : variantStock(variant);
  const out = digital ? !variant : stock === 0 || !variant;
  const overview = overviewOf(product);
  const words = campusWords(campusVoice([offerKind(product)]));
  const outline = productOutline(product);
  const lines = outline.length ? outline : descriptionLines(overview);
  const lead = lines[0] || words.note;
  const rest = lines[0] ? lines.slice(1) : [];
  const facts = copy.facts.map((label) => ({ label, value: tagValue(product, label) })).filter((item) => item.value);
  const chip = productTypeChip(product);

  async function addToCart() {
    if (!variant?.id || out) return;
    setAdding(true);
    await storeFetch(
      "/api/shop/cart",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant_id: variant.id, quantity: 1 }),
      },
      pathname,
    );
    setAdding(false);
    router.push(href("/cart"));
  }

  return (
    <main className={`${copy.prefix}-home ${copy.prefix}-product`}>
      <section className={`${copy.prefix}-product-hero`}>
        <div className={`${copy.prefix}-product-media`}>{media?.src ? <img src={media.src} alt={media.alt || product.title} /> : null}</div>
        <div className={`${copy.prefix}-product-copy`}>
          {chip ? <p className={`${copy.prefix}-chip is-inline`}>{chip}</p> : null}
          <h1>{product.title}</h1>
          <p className={`${copy.prefix}-price`}>{formatMoney(variant?.price ?? 0, brand.currency)}</p>
          <p className={`${copy.prefix}-product-lead`}>{lead}</p>
          {facts.length ? (
            <ul className={`${copy.prefix}-facts`}>
              {facts.map((fact) => (
                <li key={fact.label}>
                  <span>{fact.label}</span>
                  <strong>{fact.value}</strong>
                </li>
              ))}
            </ul>
          ) : null}
          <button type="button" className={`${copy.prefix}-cta`} disabled={out || adding} onClick={() => void addToCart()}>
            {out ? "Unavailable" : adding ? "Adding…" : productPageCta(product)}
          </button>
        </div>
      </section>

      {rest.length ? (
        <section className={`${copy.prefix}-section`}>
          <p className={`${copy.prefix}-kicker`}>{words.timeline}</p>
          <ol className={`${copy.prefix}-list`}>
            {rest.map((line, index) => (
              <li key={`${line}-${index}`}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{line}</strong>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {product.id ? (
        <section className={`${copy.prefix}-section`}>
          <ProductReviews productId={product.id} />
        </section>
      ) : null}

      {related.length ? (
        <section className={`${copy.prefix}-section`}>
          <h2>{words.more}</h2>
          <div className={`${copy.prefix}-grid`}>
            {related
              .filter((item) => sortedMedia(item).length)
              .slice(0, 4)
              .map((item) => (
                <LookCard key={item.handle} product={item} currency={brand.currency} prefix={copy.prefix} />
              ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
