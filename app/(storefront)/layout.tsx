import "./../storefront.css";
import { Suspense } from "react";
import { StoreChrome } from "@/components/storefront/chrome";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import { storefrontReady } from "@/lib/shop/storefront";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="store-app sf-shell" />}>
      <Chrome>{children}</Chrome>
    </Suspense>
  );
}

async function Chrome({ children }: { children: React.ReactNode }) {
  const shop = await storefrontReady();
  const brand = shop ? await getStorefrontBrand(shop) : null;
  return <StoreChrome brand={brand}>{children}</StoreChrome>;
}
