import Link from "next/link";
import { Suspense } from "react";
import { getHomeCatalog, storefrontReady } from "@/lib/shop/storefront";

export default function CollectionsIndex() {
  return (
    <Suspense
      fallback={
        <main className="sf-page">
          <h1 className="sf-title">Collections</h1>
        </main>
      }
    >
      <CollectionsBody />
    </Suspense>
  );
}

async function CollectionsBody() {
  const shop = await storefrontReady();
  if (!shop) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Store not found</h1>
      </main>
    );
  }
  const { collections } = await getHomeCatalog(shop.id);
  const list = collections.filter((collection) => collection.handle !== "all");

  return (
    <main className="sf-page">
      <h1 className="sf-title">Collections</h1>
      {list.length === 0 ? (
        <p className="sf-empty">
          No collections yet.{" "}
          <Link href="/" className="sf-link">
            Back to shop
          </Link>
        </p>
      ) : (
        <ul style={{ marginTop: 16 }}>
          {list.map((collection) => (
            <li key={collection.handle} className="sf-line">
              <Link href={`/collections/${collection.handle}`} className="sf-line-name">
                {collection.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
