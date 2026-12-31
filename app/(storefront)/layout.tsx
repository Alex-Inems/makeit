import "./../storefront.css";
import "./../storefront-formrest.css";
import "./../storefront-looks.css";
import "./../storefront-ukema.css";
import "./../storefront-orisis.css";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { StoreChrome } from "@/components/storefront/chrome";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import { storefrontReady } from "@/lib/shop/storefront";
import { layoutForLook, parseStoreTemplate } from "@/lib/storefront/template";
import { storeFontStylesheet } from "@/lib/storefront/fonts";
import { applyPreviewLook } from "@/lib/storefront/templates";
import { StoreTemplateProvider } from "@/lib/storefront/template-context";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const YANGAA_ICON = "/yangaa-logo.png";
const YANGAA_APPLE = "/dashboard/icons/apple-touch-icon.png";

export async function generateMetadata(): Promise<Metadata> {
  const shop = await storefrontReady();
  const brand = shop ? await getStorefrontBrand(shop) : null;
  const logo = brand?.logo_url?.trim() || "";
  const icon = logo || YANGAA_ICON;
  const svg = icon.endsWith(".svg");
  return {
    icons: {
      icon: [{ url: icon, ...(svg ? { type: "image/svg+xml" } : {}) }],
      shortcut: [icon],
      apple: svg ? YANGAA_APPLE : icon,
    },
  };
}

export default function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="store-app sf-shell" />}>
      <Chrome>{children}</Chrome>
    </Suspense>
  );
}

async function Chrome({ children }: { children: React.ReactNode }) {
  const shop = await storefrontReady();
  const loaded = shop ? await getStorefrontBrand(shop) : null;
  const requestHeaders = await headers();
  const previewLook = requestHeaders.get("x-makeit-preview-template");
  const requestPath = requestHeaders.get("x-makeit-path") || "";
  const hideFooter = /\/checkout(?:\/|$)/.test(requestPath) || /\/cart(?:\/|$)/.test(requestPath);
  const brand = loaded ? applyPreviewLook(loaded, previewLook) : null;
  const template = parseStoreTemplate(layoutForLook(brand?.store_look, brand?.store_template));
  return (
    <StoreTemplateProvider initial={template}>
      <link rel="stylesheet" href={storeFontStylesheet(brand?.font)} />
      <StoreChrome brand={brand} template={template} previewLook={previewLook} savedLook={loaded?.store_look} hideFooter={hideFooter}>
        {children}
      </StoreChrome>
    </StoreTemplateProvider>
  );
}
