import { Suspense } from "react";
import { getPolicy } from "@/lib/shop/storefront";

export default function PolicyPage({ params }: { params: Promise<{ handle: string }> }) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Loading…</main>}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const policy = await getPolicy(handle);
  if (!policy) {
    return <main className="mx-auto max-w-3xl px-4 py-20 text-sm text-muted">Policy not found.</main>;
  }
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-4xl tracking-tight">{policy.title}</h1>
      <p className="mt-8 whitespace-pre-line text-[16px] leading-8 text-[color:var(--store-muted)]">{policy.body}</p>
    </main>
  );
}
