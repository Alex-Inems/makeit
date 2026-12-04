"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { storeFetch, storeHref } from "@/lib/storefront/client";

export default function AccountLogin() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-sm px-4 py-16 text-sm text-muted">Loading…</main>}>
      <LoginBody />
    </Suspense>
  );
}

function LoginBody() {
  const router = useRouter();
  const pathname = usePathname();
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") || "");
    const res = await storeFetch(
      "/api/shop/account",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      },
      pathname,
    );
    if (!res.ok) {
      setError("No customer with that email. Place an order or add the customer in admin.");
      return;
    }
    router.push(storeHref("/account", pathname));
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold">Login</h1>
      <p className="mt-2 text-sm text-muted">Enter the email on your customer account.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-3">
        <input name="email" type="email" required className="h-11 w-full rounded-lg border border-line px-3" placeholder="Email" />
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button className="h-11 w-full rounded-full bg-accent text-sm font-medium text-white">Sign in</button>
      </form>
    </main>
  );
}
