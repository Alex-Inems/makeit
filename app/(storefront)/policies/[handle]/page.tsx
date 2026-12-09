import { Suspense } from "react";
import { getPolicy } from "@/lib/shop/storefront";

const PLACEHOLDERS: Record<string, { title: string; body: string }> = {
  "refund-policy": {
    title: "Return Policy",
    body: "Request a return or refund within 14 days of delivery. Items should be unused and in original condition.",
  },
  "privacy-policy": {
    title: "Privacy",
    body: "We collect order and contact details only to fulfill purchases and support delivery.",
  },
  "terms-of-service": {
    title: "Terms",
    body: "Use of this store is subject to applicable law. Orders are confirmed after you place them.",
  },
};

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
  const policy = (await getPolicy(handle)) ?? PLACEHOLDERS[handle];
  if (!policy) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Policy</h1>
        <p className="sf-note">This page is not available yet.</p>
      </main>
    );
  }
  const title = "title" in policy ? policy.title : policy.title;
  const body = "body" in policy ? policy.body : policy.body;
  return (
    <main className="sf-page">
      <h1 className="sf-title">{title}</h1>
      <p className="sf-prose" style={{ whiteSpace: "pre-line" }}>
        {body}
      </p>
    </main>
  );
}
