import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { AdminDashboard } from "@/components/platform/admin-dashboard";
import { AdminLogin } from "@/components/platform/admin-login";
import { loadPlatformAnalytics } from "@/lib/platform/analytics";
import { isPlatformAdmin } from "@/lib/platform/session";
import { incomingHost } from "@/lib/shop/url";

export const metadata: Metadata = {
  title: "Yangaa Admin",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<main className="min-h-svh bg-[#f4f1ec]" />}>
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  if (!(await isPlatformAdmin())) return <AdminLogin />;
  const data = await loadPlatformAnalytics(incomingHost(await headers()));
  return <AdminDashboard data={data} />;
}
