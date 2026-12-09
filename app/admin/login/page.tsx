"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MakeitMark } from "@/components/admin/icons";
import { readJson } from "@/lib/http/json";

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await readJson(res, { error: "Could not log in" });
    if (!res.ok) {
      setError(json.error || "Could not log in");
      return;
    }
    router.push(params.get("from") || "/admin/setup");
    router.refresh();
  }

  return (
    <main className="admin-app flex min-h-svh items-center justify-center bg-ink px-6">
      <form onSubmit={onSubmit} className="p-card w-full max-w-[380px] p-8">
        <div className="flex justify-center">
          <MakeitMark />
        </div>
        <h1 className="mt-4 text-center text-[20px] font-semibold">Log in to MAKEIT</h1>
        <p className="mt-1 text-center text-[13px] text-muted">Continue to your store</p>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="p-input mt-6"
          placeholder="Email"
          autoComplete="email"
          autoFocus
          required
        />
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="p-input mt-3"
          placeholder="Password"
          autoComplete="current-password"
          required
        />
        {error ? <p className="mt-2 text-[13px] text-danger">{error}</p> : null}
        <button type="submit" className="p-btn p-btn-primary mt-4 h-9 w-full">
          Log in
        </button>
        <p className="mt-4 text-center text-[13px] text-muted">
          New to MAKEIT?{" "}
          <Link href="/admin/signup" className="font-medium text-ink">
            Create account
          </Link>
        </p>
      </form>
    </main>
  );
}
