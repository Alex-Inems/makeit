import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-4 px-6 py-16">
      <Link href="/" className="text-sm font-semibold">
        Yangaa
      </Link>
      <h1 className="text-3xl font-semibold">Terms of service</h1>
      <p className="text-muted">
        Yangaa provides software for creating and running an online store. Each seller is responsible for their products,
        prices, fulfilment, and customer communication. Free is $0. Growth is $20/month. Business is $40/month.
      </p>
      <Link href="/" className="text-sm font-semibold text-accent">
        Back to Yangaa
      </Link>
    </main>
  );
}
