"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { discountPercent, formatMoney } from "@/lib/shop/money";
import { primaryVariant, productPurchasable, sortedMedia, type StoreProduct } from "@/lib/storefront/model";
import { storeHref } from "@/lib/storefront/client";
import { ProductImage } from "./placeholder";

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
  const variant = primaryVariant(product);
  const price = variant?.price ?? 0;
  const compare = variant?.compare_at_price ?? null;
  const media = sortedMedia(product)[0];
  const onSale = Boolean(compare && compare > price);
  const inStock = productPurchasable(product);
  const alt = media?.alt || product.title;

  return (
    <Link href={storeHref(`/products/${product.handle}`, pathname)} className="sf-card">
      <div className="sf-card-media">
        {onSale ? <span className="sf-badge">Sale</span> : null}
        {!inStock ? <span className="sf-badge sf-badge-muted">Out of stock</span> : null}
        <ProductImage src={media?.src} alt={alt} lazy={!eager} priority={eager} />
      </div>
      <p className="sf-card-name">{product.title}</p>
      <p className={`sf-price${onSale ? " sf-price-sale" : ""}`}>
        {formatMoney(price, currency)}
        {onSale ? <span className="sf-compare">{formatMoney(compare as number, currency)}</span> : null}
      </p>
    </Link>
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
