import { Suspense } from "react";
import { policyByHandle } from "@/lib/shop/policies";
import { getPolicy } from "@/lib/shop/storefront";

const FALLBACK = { name: "this store", email: "the store owner", city: null, phone: null };

export default function PolicyPage({ params }: { params: Promise<{ handle: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="sf-page">
          <h1 className="sf-title">Policy</h1>
        </main>
      }
    >
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const policy = (await getPolicy(handle)) ?? policyByHandle(handle, FALLBACK);
  if (!policy) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Policy</h1>
        <p className="sf-note">This page is not available yet.</p>
      </main>
    );
  }
  return (
    <main className="sf-page">
      <h1 className="sf-title">{policy.title}</h1>
      <div className="sf-prose">{policy.body}</div>
    </main>
  );
}
