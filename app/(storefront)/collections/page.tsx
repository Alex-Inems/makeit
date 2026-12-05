import Link from "next/link";
import { Suspense } from "react";
import { getHomeCatalog, storefrontReady } from "@/lib/shop/storefront";

export default function CollectionsIndex() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-[1200px] px-5 py-20 text-sm text-muted">Loading…</main>}>
      <CollectionsBody />
    </Suspense>
  );
}

async function CollectionsBody() {
  const shop = await storefrontReady();
  if (!shop) {
    return <main className="mx-auto max-w-[1200px] px-5 py-20 text-sm text-muted">Store not found.</main>;
  }
  const { collections } = await getHomeCatalog(shop.id);
  const list = collections.filter((collection) => collection.handle !== "all");

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-12">
      <h1 className="text-3xl tracking-tight md:text-5xl">Collections</h1>
      <p className="mt-3 max-w-xl text-[16px] text-[color:var(--store-muted)]">Shop {shop.name} by series.</p>
      <ul className="mt-10 grid gap-8 sm:grid-cols-2">
        {list.map((collection) => (
          <li key={collection.handle}>
            <Link href={`/collections/${collection.handle}`} className="group block">
              <div className="aspect-[16/10] overflow-hidden bg-[color:var(--store-surface)]">
                {collection.image_src ? (
                  <img src={collection.image_src} alt={collection.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                ) : null}
              </div>
              <p className="mt-3 text-[18px]">{collection.title}</p>
              {collection.body_html ? (
                <p className="mt-1 text-[14px] text-[color:var(--store-muted)]">{collection.body_html.replace(/<[^>]+>/g, " ").trim()}</p>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
