import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AdminLogin } from "@/components/platform/admin-login";
import { AdminStore } from "@/components/platform/admin-store";
import { loadPlatformStore } from "@/lib/platform/analytics";
import { isPlatformAdmin } from "@/lib/platform/session";
import { incomingHost } from "@/lib/shop/url";

export const metadata: Metadata = {
  title: "Yangaa store",
  robots: { index: false, follow: false },
};

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-svh bg-[#f4f1ec]" />}>
      <StoreGate params={params} />
    </Suspense>
  );
}

async function StoreGate({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isPlatformAdmin())) return <AdminLogin />;
  const { id } = await params;
  const store = await loadPlatformStore(id, incomingHost(await headers()));
  if (!store) notFound();
  return <AdminStore store={store} />;
}
