import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-4 px-6 py-16">
      <Link href="/" className="text-sm font-semibold">
        Yangaa
      </Link>
      <h1 className="text-3xl font-semibold">Privacy policy</h1>
      <p className="text-muted">
        Yangaa hosts online stores for sellers. Account details, store content, and order records are used to run the
        shop, process checkout, and support the seller. Customer privacy settings for an individual store are managed by
        that store owner.
      </p>
      <Link href="/" className="text-sm font-semibold text-accent">
        Back to Yangaa
      </Link>
    </main>
  );
}
