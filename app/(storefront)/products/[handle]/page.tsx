import { Suspense } from "react";
import { ProductView } from "@/components/storefront/product-view";
import { getStorefrontBrand } from "@/lib/storefront/brand";
import { emptyStoreBrand } from "@/lib/storefront/defaults";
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
  const brand = shop ? await getStorefrontBrand(shop) : emptyStoreBrand;
  const related = shop ? ((await getRelatedProducts(shop.id, handle)) as StoreProduct[]) : [];
  return <ProductView product={product} related={related} brand={brand} />;
}
