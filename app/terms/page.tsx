import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function TermsPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-4 bg-background px-6 pt-24 pb-16 text-ink">
      <SiteHeader />
      <h1 className="text-3xl font-semibold">Terms of service</h1>
      <p className="text-muted">
        Yangaa provides software for creating and running an online store. Each seller is responsible for their products,
        prices, fulfilment, and customer communication. Free is $0. Max is $20/month or $204/year. Scale is $40/month or $360/year.
      </p>
      <Link href="/" className="text-sm font-semibold text-[#1E40AF]">
        Back to Yangaa
      </Link>
    </main>
  );
}
