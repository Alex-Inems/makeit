"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MakeitMark } from "@/components/admin/icons";
import { isMobileEnterClient, postAuthPath } from "@/lib/auth/enter";
import { readJson } from "@/lib/http/json";

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}

function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch("/api/auth/verify-email")
      .then((res) => readJson(res, { email: "", verified: false }))
      .then((json) => {
        setEmail(json.email || "");
        if (json.verified) {
          setVerified(true);
          router.replace(postAuthPath(params.get("from"), isMobileEnterClient()));
        }
      })
      .catch(() => undefined);
  }, [params, router]);

  async function sendCode() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send" }),
    });
    const json = await readJson(res, { error: "Could not send email", sent: false, verified: false });
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not send email");
      return;
    }
    if (json.verified) {
      setVerified(true);
      router.replace(postAuthPath(params.get("from"), isMobileEnterClient()));
      return;
    }
    setSent(true);
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm", token, email }),
    });
    const json = await readJson(res, { error: "Could not verify", verified: false });
    setBusy(false);
    if (!res.ok) {
      setError(json.error || "Could not verify");
      return;
    }
    setVerified(true);
    router.replace(postAuthPath(params.get("from"), isMobileEnterClient()));
    router.refresh();
  }

  return (
    <main className="admin-app flex min-h-svh items-center justify-center bg-background px-6">
      <div className="p-card w-full max-w-[400px] p-8">
        <div className="flex items-center justify-center gap-2">
          <MakeitMark fill="#1E40AF" />
          <span className="text-[15px] font-semibold">Yangaa</span>
        </div>
        <h1 className="mt-4 text-center text-[20px] font-semibold">Verify your email</h1>
        <p className="mt-2 text-center text-[13px] text-muted">
          Confirm <strong>{email || "your email"}</strong> to start selling. You stay signed in while you do this.
        </p>

        {!sent ? (
          <button type="button" className="p-btn p-btn-primary mt-6 h-9 w-full" disabled={busy} onClick={() => void sendCode()}>
            {busy ? "Sending…" : "Send verification code"}
          </button>
        ) : (
          <form onSubmit={confirm} className="mt-6 space-y-3">
            <input
              className="p-input"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Code from email"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
            <button type="submit" className="p-btn p-btn-primary h-9 w-full" disabled={busy}>
              {busy ? "Checking…" : "Verify and start selling"}
            </button>
            <button type="button" className="p-btn p-btn-secondary h-9 w-full" disabled={busy} onClick={() => void sendCode()}>
              Resend code
            </button>
          </form>
        )}

        {error ? <p className="mt-3 text-[13px] text-danger">{error}</p> : null}
        {verified ? <p className="mt-3 text-center text-[13px] text-accent">Email verified.</p> : null}

        <p className="mt-4 text-center text-[13px] text-muted">
          <a href="/dashboard" className="font-medium text-ink">
            Go to Home
          </a>
          {" · "}you can browse the dashboard, but products stay draft until verified.
        </p>
      </div>
    </main>
  );
}
