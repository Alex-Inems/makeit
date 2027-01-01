import { Suspense } from "react";
import { ProductListing } from "@/components/storefront/listing";
import { headers } from "next/headers";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import { applyPreviewLook } from "@/lib/storefront/templates";
import type { StoreCollection, StoreProduct } from "@/lib/storefront/model";
import { listStoreProducts } from "@/backend/shop/catalog-grid";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getHomeCatalog, storefrontReady } from "@/lib/shop/storefront";

export default function CollectionPage({ params }: { params: Promise<{ handle: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="sf-page">
          <h1 className="sf-sr-only">Products</h1>
          <div className="sf-grid" aria-busy="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="sf-skel sf-skel-media" />
            ))}
          </div>
        </main>
      }
    >
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const shop = await storefrontReady();
  if (!shop) {
    return (
      <main className="sf-page">
        <h1>Store not found</h1>
      </main>
    );
  }
  const brand = applyPreviewLook(await getStorefrontBrand(shop), (await headers()).get("x-makeit-preview-template"));
  const catalog = await getHomeCatalog(shop.id, { collection: handle });
  const products = [...((catalog.products ?? []) as StoreProduct[])];
  let hasMore = Boolean(catalog.hasMore);
  const db = supabaseAdmin();
  while (hasMore && products.length < 240) {
    const page = await listStoreProducts(db, shop.id, { collection: handle, offset: products.length });
    const next = page.products as StoreProduct[];
    if (!next.length) break;
    products.push(...next);
    hasMore = page.hasMore;
  }
  const collections = (catalog.collections ?? []) as StoreCollection[];
  const current = collections.find((item) => item.handle === handle);
  return (
    <ProductListing
      heading={current?.title || (handle === "all" ? "All products" : handle)}
      products={products}
      collections={collections}
      brand={brand}
      activeCollection={handle}
      hasMore={false}
    />
  );
}
