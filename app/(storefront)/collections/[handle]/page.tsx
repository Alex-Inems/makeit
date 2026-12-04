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
  const fromDb = ((collection?.collection_products ?? []) as Array<{ products: { handle: string; title: string; product_variants?: Array<{ price: number; compare_at_price: number | null }> } | null }>)
    .map((row) => row.products)
    .filter(Boolean) as Array<{ handle: string; title: string; product_variants?: Array<{ price: number; compare_at_price: number | null }> }>;
  const products = fromDb;

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-12">
      <h1 className="text-3xl tracking-tight">{collection?.title ?? (handle === "all" ? "Products" : handle)}</h1>
      <p className="mt-2 text-[14px] text-[#6a6a6a]">{products.length} products</p>
      <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard key={product.handle} product={product} />
        ))}
      </div>
    </main>
  );
}
