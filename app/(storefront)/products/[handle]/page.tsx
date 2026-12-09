import { Suspense } from "react";
import { ProductView } from "@/components/storefront/product-view";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import type { StoreProduct } from "@/lib/storefront/model";
import { getPublishedProduct, getRelatedProducts, storefrontReady } from "@/lib/shop/storefront";

export default function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  return (
    <Suspense fallback={<ProductFallback />}>
      <Body params={params} />
    </Suspense>
  );
}

function ProductFallback() {
  return (
    <main className="sf-page sf-product">
      <div className="sf-skel" style={{ aspectRatio: "1 / 1", maxHeight: "70vh" }} />
      <div className="sf-skel sf-skel-line" />
      <div className="sf-skel sf-skel-price" />
    </main>
  );
}

async function Body({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const product = (await getPublishedProduct(handle)) as StoreProduct | null;
  if (!product) {
    return (
      <main className="sf-page">
        <h1>Product not found</h1>
      </main>
    );
  }
  const shop = await storefrontReady();
  const brand = shop
    ? await getStorefrontBrand(shop)
    : {
        name: "Store",
        currency: "NGN",
        brand_color: "#0F766E",
        logo_url: null,
        phone: null,
        tagline: "",
        description: "",
        banner_url: "",
        video_url: "",
        video_poster_url: "",
        cta_label: "Shop products",
        cta_url: "#products",
        city: null,
        email: null,
        payments: ["transfer", "cash"],
        pay: {
          bank_name: "",
          account_name: "",
          account_number: "",
          bank_note: "",
          paystack_public_key: "",
          payment_link: "",
        },
      };
  const related = shop ? ((await getRelatedProducts(shop.id, handle)) as StoreProduct[]) : [];
  return <ProductView product={product} related={related} brand={brand} />;
}
