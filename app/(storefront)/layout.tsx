import { Suspense } from "react";
import { StoreChrome } from "@/components/storefront/chrome";
import { storefrontReady } from "@/lib/shop/storefront";

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="store-app">
      <Suspense fallback={<div className="min-h-svh bg-white" />}>
        <Chrome>{children}</Chrome>
      </Suspense>
    </div>
  );
}

async function Chrome({ children }: { children: React.ReactNode }) {
  const shop = await storefrontReady();
  return <StoreChrome shopName={shop?.name ?? null}>{children}</StoreChrome>;
}
