"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { MakeitMark } from "@/components/admin/icons";
import { readJson } from "@/lib/http/json";

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="admin-app min-h-svh bg-ink" />}>
      <SignupForm />
    </Suspense>
  );
}

function SignupForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await readJson(res, { error: "Could not create account" });
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not create account");
      return;
    }
    router.push("/stores/new");
    router.refresh();
  }

  return (
    <main className="admin-app flex min-h-svh items-center justify-center bg-ink px-6">
      <form onSubmit={onSubmit} className="p-card w-full max-w-[380px] p-8">
        <div className="flex justify-center">
          <MakeitMark />
        </div>
        <h1 className="mt-4 text-center text-[20px] font-semibold">Create your MAKEIT account</h1>
        <p className="mt-1 text-center text-[13px] text-muted">Then add a store for each business</p>
        <input name="first_name" className="p-input mt-6" placeholder="First name" autoComplete="given-name" />
        <input name="email" type="email" required className="p-input mt-3" placeholder="Email" autoComplete="email" />
        <input name="password" type="password" required minLength={8} className="p-input mt-3" placeholder="Password (8+ characters)" autoComplete="new-password" />
        {error ? <p className="mt-2 text-[13px] text-danger">{error}</p> : null}
        <button type="submit" disabled={saving} className="p-btn p-btn-primary mt-4 h-9 w-full disabled:opacity-50">
          {saving ? "Creating…" : "Create account"}
        </button>
        <p className="mt-4 text-center text-[13px] text-muted">
          Already have an account?{" "}
          <Link href="/admin/login" className="font-medium text-ink">
            Log in
          </Link>
        </p>
      </form>
    </main>
  );
}
