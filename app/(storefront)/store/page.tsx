import { Suspense } from "react";
import { ProductListing } from "@/components/storefront/listing";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import type { StoreCollection, StoreProduct } from "@/lib/storefront/model";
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
      <div className="sf-search">
        <div className="sf-skel" style={{ height: 44, borderRadius: 8 }} />
      </div>
      <div className="sf-promo has-art" aria-hidden="true">
        <div className="sf-promo-media">
          <div className="sf-promo-art" />
        </div>
        <div className="sf-promo-panel">
          <div className="sf-promo-body">
            <div className="sf-skel sf-skel-line" style={{ width: 96, height: 24, borderRadius: 999 }} />
            <div className="sf-skel sf-skel-line" />
            <div className="sf-skel sf-skel-line" style={{ width: "70%" }} />
            <div className="sf-skel" style={{ width: 108, height: 40, marginTop: 8, borderRadius: 999 }} />
          </div>
        </div>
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
  const brand = await getStorefrontBrand(shop);
  const catalog = await getHomeCatalog(shop.id);
  return (
    <ProductListing
      heading={shop.name}
      products={(catalog.products ?? []) as StoreProduct[]}
      collections={(catalog.collections ?? []) as StoreCollection[]}
      brand={brand}
      hero
    />
  );
}
