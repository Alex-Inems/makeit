import { Suspense } from "react";
import { ProductCard } from "@/components/storefront/chrome";
import { getCollection } from "@/lib/shop/storefront";

export default function CollectionPage({ params }: { params: Promise<{ handle: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-[1200px] px-5 py-20 text-sm text-muted">Loading…</main>}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const collection = await getCollection(handle);
  const products = ((collection?.collection_products ?? []) as Array<{ products: Record<string, unknown> | null }>)
    .map((row) => row.products)
    .filter(Boolean) as Array<{
    handle: string;
    title: string;
    product_variants?: Array<{ price: number; compare_at_price: number | null }>;
    product_media?: Array<{ src?: string | null; alt?: string | null }>;
  }>;

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-12">
      {collection && "image_src" in collection && collection.image_src ? (
        <div className="mb-10 overflow-hidden bg-[color:var(--store-surface)]">
          <img src={collection.image_src as string} alt={collection.title} className="max-h-[420px] w-full object-cover" />
        </div>
      ) : null}
      <h1 className="text-3xl tracking-tight md:text-5xl">{collection?.title ?? (handle === "all" ? "Products" : handle)}</h1>
      {collection && "body_html" in collection && collection.body_html ? (
        <div className="store-prose mt-4 max-w-2xl text-[16px] leading-7 text-[color:var(--store-muted)]" dangerouslySetInnerHTML={{ __html: collection.body_html as string }} />
      ) : null}
      <p className="mt-4 text-[14px] text-[color:var(--store-muted)]">{products.length} products</p>
      <div className="store-product-grid mt-10">
        {products.map((product) => (
          <ProductCard key={product.handle} product={product} />
        ))}
      </div>
    </main>
  );
}
