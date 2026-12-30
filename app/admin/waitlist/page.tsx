import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLogin } from "@/components/platform/admin-login";
import { AdminWaitlist } from "@/components/platform/admin-waitlist";
import { isPlatformAdmin } from "@/lib/platform/session";
import { listWaitlistAdminLeads } from "@/lib/platform/waitlist";

export const metadata: Metadata = {
  title: "Yangaa waitlist",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<main className="min-h-svh bg-[#f4f1ec]" />}>
      <WaitlistGate />
    </Suspense>
  );
}

async function WaitlistGate() {
  if (!(await isPlatformAdmin())) return <AdminLogin />;
  const leads = await listWaitlistAdminLeads();
  return <AdminWaitlist leads={leads} />;
}
