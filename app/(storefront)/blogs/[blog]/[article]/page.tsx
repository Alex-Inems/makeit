import { Suspense } from "react";
import { getArticle } from "@/lib/shop/storefront";

export default function ArticlePage({ params }: { params: Promise<{ blog: string; article: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Loading…</main>}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Promise<{ blog: string; article: string }> }) {
  const { blog, article } = await params;
  const post = await getArticle(blog, article);
  if (!post) return <main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Article not found.</main>;
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <p className="text-[13px] tracking-wide text-[color:var(--store-muted)]">{post.author}</p>
      <h1 className="mt-2 text-4xl tracking-tight">{post.title}</h1>
      <div className="store-prose mt-8 text-[16px] leading-8" dangerouslySetInnerHTML={{ __html: post.body_html || "" }} />
    </main>
  );
}
