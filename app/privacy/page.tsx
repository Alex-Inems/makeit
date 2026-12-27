import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-4 bg-background px-6 pt-24 pb-16 text-ink">
      <SiteHeader />
      <h1 className="text-3xl font-semibold">Privacy policy</h1>
      <p className="text-muted">
        Yangaa hosts online stores for sellers. We use account details, store content, and order records to run the shop,
        process checkout, and support the seller. Customer privacy settings for an individual store are managed by that
        store owner.
      </p>
      <h2 className="text-xl font-semibold">Google sign-in</h2>
      <p className="text-muted">
        If you continue with Google, Yangaa receives your Google account email address, name, and profile details needed
        to create or sign in to your merchant account. We use that information only to authenticate you, keep your Yangaa
        account secure, and show your name in the dashboard. We do not sell Google user data, and we do not use it for
        advertising.
      </p>
      <p className="text-muted">
        Yangaa stores the signed-in account in our authentication system so you can return to your shops. You can stop
        using Google sign-in at any time and use email, phone, or password instead. To ask for access, correction, or
        deletion of your account data, contact Yangaa support from your dashboard.
      </p>
      <Link href="/" className="text-sm font-semibold text-[#1E40AF]">
        Back to Yangaa
      </Link>
    </main>
  );
}
