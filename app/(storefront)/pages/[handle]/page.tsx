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
    <main className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-4xl tracking-tight">{page.title}</h1>
      <div className="store-prose mt-8 text-[16px] leading-8" dangerouslySetInnerHTML={{ __html: page.body_html || "" }} />
    </main>
  );
}
