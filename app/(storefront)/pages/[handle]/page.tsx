import { Suspense } from "react";
import { getPage } from "@/lib/shop/storefront";
import { stripHtml } from "@/lib/storefront/model";

export default function StorePage({ params }: { params: Promise<{ handle: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="sf-page">
          <h1 className="sf-title">Page</h1>
        </main>
      }
    >
      <PageBody params={params} />
    </Suspense>
  );
}

async function PageBody({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const page = await getPage(handle);
  if (!page) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Page not found</h1>
      </main>
    );
  }
  return (
    <main className="sf-page">
      <h1 className="sf-title">{page.title}</h1>
      <p className="sf-prose">{stripHtml(page.body_html)}</p>
    </main>
  );
}
