import { Suspense } from "react";
import { BuyButton } from "@/components/storefront/buy-button";
import { formatMoney } from "@/lib/shop/money";
import { imageFor, productImages } from "@/lib/shop/media";
import { getPublishedProduct } from "@/lib/shop/storefront";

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

  return (
    <main className="mx-auto grid max-w-[1200px] gap-12 px-5 py-12 md:grid-cols-2">
      <div className="bg-[#f3f3ee]">
        {productImages[handle] ? (
          <img src={imageFor(handle)} alt={product.title} className="w-full object-cover" />
        ) : (
          <div className="aspect-square bg-[#f3f3ee]" />
        )}
      </div>
      <div className="md:pt-6">
        <p className="text-[13px] tracking-wide text-[#6a6a6a] uppercase">{product.vendor}</p>
        <h1 className="mt-2 text-3xl tracking-tight">{product.title}</h1>
        <p className="mt-4 text-[18px]">
          {variant ? formatMoney(variant.price) : null}
          {variant?.compare_at_price ? (
            <span className="ml-2 text-[15px] text-[#6a6a6a] line-through">{formatMoney(variant.compare_at_price)}</span>
          ) : null}
        </p>
        <div className="mt-6 text-[15px] leading-7 text-[#4a4a4a]" dangerouslySetInnerHTML={{ __html: product.body_html || "" }} />
        {variant ? <BuyButton variantId={variant.id} /> : null}
      </div>
    </main>
  );
}
