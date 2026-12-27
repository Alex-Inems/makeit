import "./../storefront.css";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { StoreChrome } from "@/components/storefront/chrome";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import { storefrontReady } from "@/lib/shop/storefront";
import { cookies } from "next/headers";
import { parseStoreTemplate, STORE_TEMPLATE_COOKIE } from "@/lib/storefront/template";
import { StoreTemplateProvider } from "@/lib/storefront/template-context";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const YANGAA_ICON = "/yangaa-logo.png";
const YANGAA_APPLE = "/admin/icons/apple-touch-icon.png";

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
  const brand = shop ? await getStorefrontBrand(shop) : null;
  const template = parseStoreTemplate((await cookies()).get(STORE_TEMPLATE_COOKIE)?.value);
  return (
    <StoreTemplateProvider initial={template}>
      <StoreChrome brand={brand} template={template}>
        {children}
      </StoreChrome>
    </StoreTemplateProvider>
  );
}
