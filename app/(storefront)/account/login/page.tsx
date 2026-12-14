"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { friendlyStoreError } from "@/lib/storefront/errors";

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
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [accountsEnabled, setAccountsEnabled] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (json.customer) router.replace(storeHref("/account", pathname));
        if (typeof json.accountsEnabled === "boolean") setAccountsEnabled(json.accountsEnabled);
      })
      .catch(() => undefined);
  }, [pathname, router]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const res = await storeFetch(
      "/api/shop/account",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          email: String(form.get("email") || ""),
          password: String(form.get("password") || ""),
          first_name: String(form.get("first_name") || ""),
          last_name: String(form.get("last_name") || ""),
          phone: String(form.get("phone") || ""),
        }),
      },
      pathname,
    );
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(friendlyStoreError(json.error, mode === "register" ? "Couldn’t create your account." : "Couldn’t sign in."));
      return;
    }
    router.push(storeHref("/account", pathname));
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold">{mode === "register" ? "Create account" : "Sign in"}</h1>
      <p className="mt-2 text-sm text-muted">
        {mode === "register" ? "Save your details for faster checkout and order tracking." : "Use the email on your customer account."}
      </p>
      <form onSubmit={onSubmit} className="mt-6 space-y-3">
        {mode === "register" ? (
          <>
            <input name="first_name" className="h-11 w-full rounded-xl border border-line px-3 text-base" placeholder="First name" />
            <input name="last_name" className="h-11 w-full rounded-xl border border-line px-3 text-base" placeholder="Last name" />
            <input name="phone" className="h-11 w-full rounded-xl border border-line px-3 text-base" placeholder="Phone" inputMode="tel" />
          </>
        ) : null}
        <input name="email" type="email" required className="h-11 w-full rounded-xl border border-line px-3 text-base" placeholder="Email" />
        <input
          name="password"
          type="password"
          required={mode === "register"}
          minLength={mode === "register" ? 6 : undefined}
          className="h-11 w-full rounded-xl border border-line px-3 text-base"
          placeholder={mode === "register" ? "Password (min 6)" : "Password"}
          autoComplete={mode === "register" ? "new-password" : "current-password"}
        />
        {error ? <p className="rounded-xl bg-[#FFF7ED] px-3 py-2 text-sm text-[#9A3412]">{error}</p> : null}
        <button className="h-11 w-full rounded-full bg-accent text-sm font-medium text-white" disabled={busy}>
          {busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}
        </button>
      </form>
      {accountsEnabled ? (
        <p className="mt-4 text-sm text-muted">
          {mode === "register" ? "Already have an account?" : "New here?"}{" "}
          <button type="button" className="text-accent" onClick={() => { setMode(mode === "register" ? "login" : "register"); setError(""); }}>
            {mode === "register" ? "Sign in" : "Create account"}
          </button>
        </p>
      ) : null}
      <p className="mt-3 text-sm">
        <Link href={storeHref("/", pathname)} className="text-accent">
          Back to shop
        </Link>
      </p>
    </main>
  );
}
