"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { friendlyStoreError } from "@/lib/storefront/errors";
import { OwnerDashboardLink } from "@/components/storefront/owner-dashboard-link";

type Mode = "login" | "register";

export default function AccountLogin() {
  return (
    <Suspense fallback={<main className="sf-auth" />}>
      <LoginBody />
    </Suspense>
  );
}

function LoginBody() {
  const router = useRouter();
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const params = useSearchParams();
  const next = params.get("next") || "/account";
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState("");
  const [accountsEnabled, setAccountsEnabled] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (json.customer) router.replace(storeHref(next.startsWith("/") ? next : "/account", pathname));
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
    const first_name = String(form.get("first_name") || "");
    const last_name = String(form.get("last_name") || "");

    const payload =
      mode === "register"
        ? { mode: "register", email, password, phone, first_name, last_name }
        : { mode: "login", email, password };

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
      setError(friendlyStoreError(json.error, mode === "register" ? "Couldn’t create your account." : "Couldn’t sign in."));
      return;
    }
    window.location.assign(storeHref(next.startsWith("/") ? next : "/account", pathname));
  }

  return (
    <main className="sf-auth">
      <div className="sf-auth-card">
        <p className="sf-auth-kicker">{mode === "register" ? "Join this store" : "Welcome back"}</p>
        <h1 className="sf-auth-title">{mode === "register" ? "Create account" : "Sign in"}</h1>
        <p className="sf-auth-copy">
          {mode === "register"
            ? "Use your email and a password. No verification code needed."
            : "Email and password only — no code to enter."}
        </p>

        {!authConfigured ? (
          <p className="sf-auth-banner" role="status">
            Sign-in isn’t configured for this store yet.
          </p>
        ) : null}

        <div className="sf-auth-tabs" role="tablist" aria-label="Account">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`sf-auth-tab${mode === "login" ? " is-on" : ""}`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`sf-auth-tab${mode === "register" ? " is-on" : ""}`}
            onClick={() => {
              setMode("register");
              setError("");
            }}
            disabled={!accountsEnabled}
          >
            Create account
          </button>
        </div>

        <form onSubmit={onSubmit} method="post" className="sf-auth-form">
          {mode === "register" ? (
            <div className="sf-auth-row">
              <label className="sf-field">
                <span>First name</span>
                <input name="first_name" autoComplete="given-name" placeholder="First name" />
              </label>
              <label className="sf-field">
                <span>Last name</span>
                <input name="last_name" autoComplete="family-name" placeholder="Last name" />
              </label>
            </div>
          ) : null}

          <label className="sf-field">
            <span>Email</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder="you@email.com"
            />
          </label>

          {mode === "register" ? (
            <label className="sf-field">
              <span>Phone <em>(optional)</em></span>
              <input name="phone" inputMode="tel" autoComplete="tel" placeholder="+234…" />
            </label>
          ) : null}

          <label className="sf-field">
            <span>Password</span>
            <div className="sf-auth-password">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                placeholder={mode === "register" ? "At least 6 characters" : "Your password"}
              />
              <button type="button" className="sf-auth-eye" onClick={() => setShowPassword((v) => !v)}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          {error ? (
            <p className="sf-auth-banner" role="alert">
              {error}{" "}
              {/log in instead/i.test(error) ? (
                <button
                  type="button"
                  className="sf-link"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                >
                  Log in
                </button>
              ) : null}
              {/register instead/i.test(error) ? (
                <button
                  type="button"
                  className="sf-link"
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                >
                  Register
                </button>
              ) : null}
            </p>
          ) : null}

          <button type="submit" className="sf-cta sf-auth-submit" disabled={busy || !authConfigured}>
            {busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}
          </button>
        </form>

        <OwnerDashboardLink pathname={pathname} />

        <p className="sf-auth-footer">
          <Link href={storeHref(next.startsWith("/") && next !== "/account" ? next : "/store", pathname)}>
            Continue shopping
          </Link>
        </p>
      </div>
    </main>
  );
}
