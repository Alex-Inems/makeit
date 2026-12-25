import { Suspense } from "react";
import { ProductListing } from "@/components/storefront/listing";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import type { StoreCollection, StoreProduct } from "@/lib/storefront/model";
import { getHomeCatalog, storefrontReady } from "@/lib/shop/storefront";

export default function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="sf-page">
          <h1 className="sf-sr-only">Search products</h1>
        </main>
      }
    >
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const shop = await storefrontReady();
  if (!shop) {
    return (
      <main className="sf-page">
        <h1>Store not found</h1>
      </main>
    );
  }
  const brand = await getStorefrontBrand(shop);
  const catalog = await getHomeCatalog(shop.id, { q });
  return (
    <ProductListing
      heading="Search products"
      products={(catalog.products ?? []) as StoreProduct[]}
      collections={(catalog.collections ?? []) as StoreCollection[]}
      brand={brand}
      initialQuery={q}
      hasMore={Boolean(catalog.hasMore)}
    />
  );
}
