import { Suspense } from "react";
import { getPage } from "@/lib/shop/storefront";

export default function StorePage({ params }: { params: Promise<{ handle: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Loading…</main>}>
      <PageBody params={params} />
    </Suspense>
  );
}

async function PageBody({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const page = await getPage(handle);
  if (!page) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">
        Page not found.
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold">{page.title}</h1>
      <div className="prose mt-6 text-sm" dangerouslySetInnerHTML={{ __html: page.body_html || "" }} />
    </main>
  );
}
