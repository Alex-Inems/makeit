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
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold">{policy.title}</h1>
      <p className="mt-6 text-sm leading-7 text-muted">{policy.body}</p>
    </main>
  );
}
