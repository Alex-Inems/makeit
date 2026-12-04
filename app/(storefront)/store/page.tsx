import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/storefront/chrome";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { storefrontReady } from "@/lib/shop/storefront";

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
  const { data: products } = await supabaseAdmin()
    .from("products")
    .select("handle, title, product_variants(price, compare_at_price)")
    .eq("shop_id", shop.id)
    .eq("status", "active")
    .order("title");

  return (
    <main>
      <section className="border-b border-line px-5 py-20 text-center">
        <p className="text-[13px] tracking-[0.2em] text-muted uppercase">Website</p>
        <h1 className="mt-3 text-4xl tracking-tight">{shop.name}</h1>
        <Link href="/collections/all" className="store-btn mt-8">
          Catalog
        </Link>
      </section>
      <section className="mx-auto max-w-[1200px] px-5 py-16">
        <h2 className="mb-8 text-2xl tracking-tight">Products</h2>
        {(products ?? []).length === 0 ? (
          <p className="text-[14px] text-[#6a6a6a]">This store has no products yet. Add them from admin → Products.</p>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {(products ?? []).map((product) => (
              <ProductCard key={product.handle} product={product} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
