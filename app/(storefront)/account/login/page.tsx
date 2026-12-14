"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { friendlyStoreError } from "@/lib/storefront/errors";

type Mode = "password" | "register" | "email_otp" | "phone_otp";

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
  const params = useSearchParams();
  const next = params.get("next") || "/checkout";
  const [mode, setMode] = useState<Mode>("password");
  const [error, setError] = useState("");
  const [accountsEnabled, setAccountsEnabled] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (json.customer) router.replace(storeHref(next.startsWith("/") ? next : "/checkout", pathname));
        if (typeof json.accountsEnabled === "boolean") setAccountsEnabled(json.accountsEnabled);
        if (typeof json.authConfigured === "boolean") setAuthConfigured(json.authConfigured);
      })
      .catch(() => undefined);
  }, [pathname, router, next]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "");
    const phone = String(form.get("phone") || "");
    const password = String(form.get("password") || "");
    const token = String(form.get("token") || "");
    const first_name = String(form.get("first_name") || "");
    const last_name = String(form.get("last_name") || "");

    const payload =
      mode === "register"
        ? { mode: "register", email, password, phone, first_name, last_name }
        : mode === "password"
          ? { mode: "login", email, password }
          : mode === "email_otp"
            ? sent
              ? { mode: "verify_email_otp", email, token, first_name, last_name }
              : { mode: "email_otp", email, first_name, last_name }
            : sent
              ? { mode: "verify_phone_otp", phone, token, first_name, last_name }
              : { mode: "phone_otp", phone, first_name, last_name };

    const res = await storeFetch(
      "/api/shop/account",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      pathname,
    );
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(friendlyStoreError(json.error, "Couldn’t sign in."));
      return;
    }
    if (json.sent) {
      setSent(true);
      return;
    }
    router.push(storeHref(next.startsWith("/") ? next : "/checkout", pathname));
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold">
        {mode === "register" ? "Create account" : "Sign in to checkout"}
      </h1>
      <p className="mt-2 text-sm text-muted">
        You need an account before paying. Use email, phone code, or password.
      </p>

      {!authConfigured ? (
        <p className="mt-4 rounded-xl bg-[#FFF7ED] px-3 py-2 text-sm text-[#9A3412]">
          This store still needs Supabase Auth keys (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) to sign shoppers in.
        </p>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
        {(
          [
            ["password", "Password"],
            ["register", "Sign up"],
            ["email_otp", "Email code"],
            ["phone_otp", "Phone code"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`min-h-10 rounded-xl border px-3 ${mode === id ? "border-accent bg-accent/10 font-medium" : "border-line"}`}
            onClick={() => {
              setMode(id);
              setSent(false);
              setError("");
            }}
            disabled={id === "register" && !accountsEnabled}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-3">
        {mode === "register" || mode === "email_otp" || mode === "phone_otp" ? (
          <>
            <input name="first_name" className="h-11 w-full rounded-xl border border-line px-3 text-base" placeholder="First name" />
            <input name="last_name" className="h-11 w-full rounded-xl border border-line px-3 text-base" placeholder="Last name" />
          </>
        ) : null}
        {mode === "phone_otp" ? (
          <input
            name="phone"
            className="h-11 w-full rounded-xl border border-line px-3 text-base"
            placeholder="Phone (+234…)"
            inputMode="tel"
            required
            disabled={sent}
          />
        ) : (
          <input
            name="email"
            type="email"
            required
            className="h-11 w-full rounded-xl border border-line px-3 text-base"
            placeholder="Email"
            disabled={mode !== "password" && mode !== "register" && sent}
          />
        )}
        {mode === "register" ? (
          <input name="phone" className="h-11 w-full rounded-xl border border-line px-3 text-base" placeholder="Phone" inputMode="tel" />
        ) : null}
        {mode === "password" || mode === "register" ? (
          <input
            name="password"
            type="password"
            required
            minLength={6}
            className="h-11 w-full rounded-xl border border-line px-3 text-base"
            placeholder={mode === "register" ? "Password (min 6)" : "Password"}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
          />
        ) : null}
        {sent ? (
          <input
            name="token"
            className="h-11 w-full rounded-xl border border-line px-3 text-base"
            placeholder="Enter code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
        ) : null}
        {error ? <p className="rounded-xl bg-[#FFF7ED] px-3 py-2 text-sm text-[#9A3412]">{error}</p> : null}
        <button className="h-11 w-full rounded-full bg-accent text-sm font-medium text-white" disabled={busy || !authConfigured}>
          {busy ? "Please wait…" : mode === "password" || mode === "register" ? (mode === "register" ? "Create account" : "Sign in") : sent ? "Verify code" : "Send code"}
        </button>
      </form>

      <p className="mt-4 text-sm">
        <Link href={storeHref("/cart", pathname)} className="text-accent">
          Back to cart
        </Link>
      </p>
    </main>
  );
}
