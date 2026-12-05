import { Suspense } from "react";
import Link from "next/link";
import { BuyButton } from "@/components/storefront/buy-button";
import { ProductCard } from "@/components/storefront/chrome";
import { formatMoney } from "@/lib/shop/money";
import { imageFor, productImages } from "@/lib/shop/media";
import { getPublishedProduct, getRelatedProducts, storefrontReady } from "@/lib/shop/storefront";

export default function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-[1200px] px-5 py-20 text-sm text-muted">Loading…</main>}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const product = await getPublishedProduct(handle);
  if (!product) {
    return <main className="mx-auto max-w-[1200px] px-5 py-20 text-sm text-muted">Product not found.</main>;
  }
  const variant = product.product_variants?.[0];
  const media = (product.product_media ?? []).filter((item: { src?: string | null }) => item.src);
  const fallback = productImages[handle] ? imageFor(handle) : "";
  const photos: Array<{ src: string; alt: string }> = media.length
    ? media.map((item: { src: string; alt?: string | null }) => ({ src: item.src, alt: item.alt || product.title }))
    : fallback
      ? [{ src: fallback, alt: product.title }]
      : [];
  const shop = await storefrontReady();
  const related = shop ? await getRelatedProducts(shop.id, handle) : [];
  const tags = Array.isArray(product.tags) ? product.tags : [];

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-12">
      <p className="text-[13px] text-[color:var(--store-muted)]">
        <Link href="/collections/all" className="hover:underline">
          Shop
        </Link>
        <span> / {product.title}</span>
      </p>
      <div className="mt-6 grid gap-12 md:grid-cols-2">
        <div className="space-y-3">
          {photos.length ? (
            photos.map((photo) => (
              <div key={photo.src} className="overflow-hidden bg-[color:var(--store-surface)]">
                <img src={photo.src} alt={photo.alt} className="w-full object-cover" />
              </div>
            ))
          ) : (
            <div className="aspect-square bg-[color:var(--store-surface)]" />
          )}
        </div>
        <div className="md:sticky md:top-8 md:self-start md:pt-2">
          {product.vendor ? <p className="text-[13px] tracking-wide text-[color:var(--store-muted)] uppercase">{product.vendor}</p> : null}
          <h1 className="mt-2 text-3xl tracking-tight md:text-4xl">{product.title}</h1>
          <p className="mt-4 text-[18px]">
            {variant ? formatMoney(variant.price) : null}
            {variant?.compare_at_price ? (
              <span className="ml-2 text-[15px] text-[color:var(--store-muted)] line-through">{formatMoney(variant.compare_at_price)}</span>
            ) : null}
          </p>
          <div className="store-prose mt-6 text-[15px] leading-7 text-[color:var(--store-muted)]" dangerouslySetInnerHTML={{ __html: product.body_html || "" }} />
          {variant ? <BuyButton variantId={variant.id} /> : null}
          {product.product_type ? <p className="mt-6 text-[13px] text-[color:var(--store-muted)]">Type · {product.product_type}</p> : null}
          {tags.length ? (
            <p className="mt-2 text-[13px] text-[color:var(--store-muted)]">
              {tags.map((tag: string) => (
                <span key={tag} className="mr-2">
                  #{tag}
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </div>
      {related.length ? (
        <section className="mt-20">
          <h2 className="mb-8 text-2xl tracking-tight">You may also like</h2>
          <div className="store-product-grid">
            {related.map((item) => (
              <ProductCard key={item.handle} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
