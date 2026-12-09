"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { MakeitMark } from "@/components/admin/icons";
import { readJson } from "@/lib/http/json";
import { STORE_INDUSTRIES } from "@/lib/shop/industries";
import { storefrontHost } from "@/lib/shop/url";

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="admin-app min-h-svh bg-ink" />}>
      <SignupForm />
    </Suspense>
  );
}

function handlePreview(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "store";
}

function SignupForm() {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [storeName, setStoreName] = useState("");
  const handle = useMemo(() => handlePreview(storeName), [storeName]);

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
    window.location.assign("/admin");
  }

  return (
    <main className="admin-app flex min-h-svh items-center justify-center bg-ink px-6 py-10">
      <form onSubmit={onSubmit} className="p-card w-full max-w-[440px] p-8">
        <div className="flex justify-center">
          <MakeitMark />
        </div>
        <h1 className="mt-4 text-center text-[20px] font-semibold">Create your store</h1>
        <p className="mt-1 text-center text-[13px] text-muted">One email. Your storefront opens with a default theme you can fill with products.</p>
        <input name="first_name" className="p-input mt-6" placeholder="Your name" autoComplete="given-name" />
        <input name="email" type="email" required className="p-input mt-3" placeholder="Email" autoComplete="email" />
        <input name="password" type="password" required minLength={8} className="p-input mt-3" placeholder="Password (8+ characters)" autoComplete="new-password" />
        <input
          name="name"
          required
          value={storeName}
          onChange={(event) => setStoreName(event.target.value)}
          className="p-input mt-3"
          placeholder="Store name"
        />
        {storeName.trim() ? <p className="mt-1 text-[12px] text-muted">Store URL: {storefrontHost(handle)}</p> : null}
        <select name="industry" className="p-input mt-3" defaultValue={STORE_INDUSTRIES[0]}>
          {STORE_INDUSTRIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <input name="city" className="p-input mt-3" placeholder="City" />
        <input name="phone" type="tel" required inputMode="tel" className="p-input mt-3" placeholder="WhatsApp number" autoComplete="tel" />
        <p className="mt-1 text-[12px] text-muted">Customers will use this number on the WhatsApp button on your store.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <select name="currency" className="p-input" defaultValue="NGN">
            <option>NGN</option>
            <option>USD</option>
            <option>GHS</option>
            <option>KES</option>
            <option>GBP</option>
          </select>
          <select name="country_code" className="p-input" defaultValue="NG">
            <option value="NG">Nigeria</option>
            <option value="GH">Ghana</option>
            <option value="KE">Kenya</option>
            <option value="US">United States</option>
            <option value="GB">United Kingdom</option>
          </select>
        </div>
        <label className="mt-4 flex items-start gap-3 text-[13px] leading-5 text-muted">
          <input name="policies_consent" type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]" />
          <span>
            I agree to publish Return, Privacy, Terms, Delivery, Contact, and Legal notice policies. These state that MAKEIT hosts this store and is not the seller. I can edit store copy later.
          </span>
        </label>
        {error ? <p className="mt-2 text-[13px] text-danger">{error}</p> : null}
        <button type="submit" disabled={saving} className="p-btn p-btn-primary mt-4 h-9 w-full disabled:opacity-50">
          {saving ? "Creating your store…" : "Create store"}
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
