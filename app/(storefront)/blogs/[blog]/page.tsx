import Link from "next/link";
import { Suspense } from "react";
import { getArticles, storefrontReady } from "@/lib/shop/storefront";

export default function BlogIndex({ params }: { params: Promise<{ blog: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-5 py-20 text-sm text-muted">Loading…</main>}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Promise<{ blog: string }> }) {
  const { blog } = await params;
  const shop = await storefrontReady();
  if (!shop) return <main className="mx-auto max-w-3xl px-5 py-20 text-sm text-muted">Store not found.</main>;
  const articles = await getArticles(shop.id);

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <p className="text-[13px] tracking-[0.18em] uppercase text-[color:var(--store-muted)]">Journal</p>
      <h1 className="mt-2 text-4xl tracking-tight">{shop.name} notes</h1>
      <ul className="mt-12 space-y-10">
        {articles.map((article) => (
          <li key={article.handle} className="border-t border-[color:var(--store-surface)] pt-8">
            <Link href={`/blogs/${blog}/${article.handle}`} className="block">
              <h2 className="text-2xl tracking-tight">{article.title}</h2>
              {article.summary_html ? (
                <p className="mt-2 text-[15px] leading-7 text-[color:var(--store-muted)]">{String(article.summary_html).replace(/<[^>]+>/g, " ").trim()}</p>
              ) : null}
              <p className="mt-3 text-[13px] text-[color:var(--store-muted)]">{article.author || shop.name}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
