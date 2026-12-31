"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GoogleSignInButton } from "@/components/admin/google-sign-in";
import { MakeitMark } from "@/components/admin/icons";
import { isMobileEnterClient, postAuthPath } from "@/lib/auth/enter";
import { readJson } from "@/lib/http/json";

type Mode = "password" | "email_otp" | "phone_otp";

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(params.get("error") || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch("/api/auth/me")
      .then(async (res) => {
        if (res.ok) {
          window.location.replace(postAuthPath(params.get("from"), isMobileEnterClient()));
          return;
        }
        const json = (await res.json().catch(() => ({}))) as { waitlist?: boolean };
        if (json.waitlist) window.location.replace("/waitlist");
      })
      .catch(() => undefined);
  }, [params]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const payload =
        mode === "password"
          ? { mode: "password", email, password }
          : mode === "email_otp"
            ? sent
              ? { mode: "verify_email_otp", email, token }
              : { mode: "email_otp", email }
            : sent
              ? { mode: "verify_phone_otp", phone, token }
              : { mode: "phone_otp", phone };

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await readJson(res, { error: "Could not log in", sent: false });
      if (!res.ok) {
        setError(json.error || "Could not log in");
        return;
      }
      if (json.sent) {
        setSent(true);
        return;
      }
      window.location.assign(postAuthPath(params.get("from"), isMobileEnterClient()));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-app flex min-h-svh items-center justify-center bg-background px-6">
      <form onSubmit={onSubmit} className="p-card w-full max-w-[400px] p-8">
        <div className="flex items-center justify-center gap-2">
          <MakeitMark fill="#1E40AF" />
          <span className="text-[15px] font-semibold">Yangaa</span>
        </div>
        <h1 className="mt-4 text-center text-[20px] font-semibold">Log in to Yangaa</h1>
        <p className="mt-1 text-center text-[13px] text-muted">Google, email, phone code, or password</p>

        <div className="mt-5">
          <GoogleSignInButton from="login" next={params.get("from") || undefined} />
        </div>
        <p className="mt-4 text-center text-[12px] text-muted">or continue with</p>

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#f5f6f8] p-1 text-[12px] font-medium">
          {(
            [
              ["password", "Password"],
              ["email_otp", "Email code"],
              ["phone_otp", "Phone code"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`rounded-lg px-2 py-2 ${mode === id ? "bg-white shadow-sm" : "text-muted"}`}
              onClick={() => {
                setMode(id);
                setSent(false);
                setToken("");
                setError("");
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "phone_otp" ? (
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="p-input mt-4"
            placeholder="Phone (+234…)"
            autoComplete="tel"
            inputMode="tel"
            required
            disabled={sent}
          />
        ) : (
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="p-input mt-4"
            placeholder="Email"
            autoComplete="email"
            required
            disabled={mode !== "password" && sent}
          />
        )}

        {mode === "password" ? (
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="p-input mt-3"
            placeholder="Password"
            autoComplete="current-password"
            required
          />
        ) : null}

        {sent ? (
          <input
            value={token}
            onChange={(event) => setToken(event.target.value)}
            className="p-input mt-3"
            placeholder="Enter code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
        ) : null}

        {error ? (
          <p className="mt-2 text-[13px] text-danger">
            {error}{" "}
            {/register instead|waitlist/i.test(error) ? (
              <Link href="/waitlist" className="font-medium text-ink">
                Join waitlist
              </Link>
            ) : null}
          </p>
        ) : null}
        <button type="submit" className="p-btn p-btn-primary mt-4 h-9 w-full" disabled={busy}>
          {busy ? "Please wait…" : mode === "password" ? "Log in" : sent ? "Verify code" : "Send code"}
        </button>
        <p className="mt-4 text-center text-[13px] text-muted">
          New to Yangaa?{" "}
          <Link href="/waitlist" className="font-medium text-ink">
            Join waitlist
          </Link>
        </p>
        <p className="mt-3 text-center text-[12px] leading-5 text-muted">
          Yangaa · TheBaleLabs Ltd{" · "}
          <Link href="/privacy" className="underline">Privacy</Link>
          {" · "}
          <Link href="/cookies" className="underline">Cookies</Link>
          {" · "}
          <Link href="/terms" className="underline">Terms</Link>
        </p>
      </form>
    </main>
  );
}
