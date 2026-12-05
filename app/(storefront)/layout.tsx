import { headers } from "next/headers";
import { Suspense } from "react";
import { StoreChrome } from "@/components/storefront/chrome";
import { storefrontReady } from "@/lib/shop/storefront";
import { getShopTheme } from "@/lib/themes/load";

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
  const preview = (await headers()).get("x-makeit-preview-theme");
  const theme = shop ? await getShopTheme(shop.id, preview, shop.brand_color) : null;
  return (
    <StoreChrome shopName={shop?.name ?? null} theme={theme}>
      {children}
    </StoreChrome>
  );
}
