import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLogin } from "@/components/platform/admin-login";
import { AdminMail } from "@/components/platform/admin-mail";
import { listPlatformMail } from "@/backend/mail/templates";
import { isPlatformAdmin } from "@/lib/platform/session";

export const metadata: Metadata = {
  title: "Yangaa automatic emails",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<main className="min-h-svh bg-[#f4f1ec]" />}>
      <MailGate />
    </Suspense>
  );
}

async function MailGate() {
  if (!(await isPlatformAdmin())) return <AdminLogin />;
  const mail = await listPlatformMail();
  return <AdminMail templates={mail.templates} ready={mail.ready} />;
}
