import { Suspense } from "react";
import { HomepageSections } from "@/components/storefront/sections";
import { getHomeCatalog, storefrontReady } from "@/lib/shop/storefront";
import { getShopTheme } from "@/lib/themes/load";
import { defaultStudioTheme } from "@/lib/themes/presets";
import { headers } from "next/headers";

export default function OnlineStoreHome() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-[1200px] px-5 py-20 text-sm text-muted">Loading…</main>}>
      <StoreHome />
    </Suspense>
  );
}

async function StoreHome() {
  const shop = await storefrontReady();
  if (!shop) {
    return (
      <main className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="text-3xl tracking-tight">Store not found</h1>
        <p className="mt-3 text-[14px] text-muted">This business URL is not live yet. Check the address or open the store from MAKEIT admin.</p>
      </main>
    );
  }
  const preview = (await headers()).get("x-makeit-preview-theme");
  const theme = (await getShopTheme(shop.id, preview, shop.brand_color)) ?? defaultStudioTheme();
  const catalog = await getHomeCatalog(shop.id);

  return (
    <HomepageSections
      sections={theme.settings.sections}
      shopName={shop.name}
      presetId={theme.preset}
      products={catalog.products}
      collections={catalog.collections}
      articles={catalog.articles}
      testimonials={theme.settings.testimonials ?? []}
    />
  );
}
