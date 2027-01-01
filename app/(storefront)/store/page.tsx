import { Suspense } from "react";
import { ProductListing } from "@/components/storefront/listing";
import { headers } from "next/headers";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import { applyPreviewLook } from "@/lib/storefront/templates";
import type { StoreCollection, StoreProduct } from "@/lib/storefront/model";
import type { JournalArticle } from "@/components/storefront/looks/kit";
import { getHomeCatalog, storefrontReady } from "@/lib/shop/storefront";

export default function OnlineStoreHome() {
  return (
    <Suspense fallback={<ListingFallback />}>
      <StoreHome />
    </Suspense>
  );
}

function ListingFallback() {
  return (
    <main className="sf-page">
      <div className="sf-hero has-art" aria-hidden="true">
        <div className="sf-hero-media sf-hero-art" />
        <div className="sf-hero-scrim" />
        <div className="sf-hero-body">
          <div className="sf-skel sf-skel-line" />
          <div className="sf-skel sf-skel-line" />
          <div className="sf-skel" style={{ height: 48, marginTop: 12 }} />
        </div>
      </div>
      <div className="sf-search">
        <div className="sf-skel" style={{ height: 44, borderRadius: 8 }} />
      </div>
      <div className="sf-ad" aria-hidden="true">
        <div className="sf-skel" style={{ height: 220, borderRadius: 16 }} />
      </div>
      <div className="sf-grid" aria-busy="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="sf-card" aria-hidden="true">
            <div className="sf-skel sf-skel-media" />
            <div className="sf-skel sf-skel-line" />
            <div className="sf-skel sf-skel-price" />
          </div>
        ))}
      </div>
    </main>
  );
}

async function StoreHome() {
  const shop = await storefrontReady();
  if (!shop) {
    return (
      <main className="sf-page">
        <h1>Store not found</h1>
        <p className="sf-note">This store URL is not live yet.</p>
      </main>
    );
  }
  const brand = applyPreviewLook(await getStorefrontBrand(shop), (await headers()).get("x-makeit-preview-template"));
  const catalog = await getHomeCatalog(shop.id);
  return (
    <ProductListing
      heading={shop.name}
      products={(catalog.products ?? []) as StoreProduct[]}
      collections={(catalog.collections ?? []) as StoreCollection[]}
      brand={brand}
      hero
      hasMore={Boolean(catalog.hasMore)}
      articles={(catalog.articles ?? []) as JournalArticle[]}
    />
  );
}
