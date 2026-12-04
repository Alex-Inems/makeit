"use client";

import { useState } from "react";
import { readJson } from "@/lib/http/json";

const industries = [
  "Fashion and apparel",
  "Food and drink",
  "Beauty and personal care",
  "Electronics",
  "Home and garden",
  "Health",
  "Services",
  "Other",
];

export default function NewStorePage() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/shop/shops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries())),
    });
    const json = await readJson(res, { error: "Could not create store" });
    if (!res.ok) {
      setSaving(false);
      setError(json.error || "Could not create store");
      return;
    }
    window.location.assign("/admin");
  }

  return (
    <main className="mx-auto max-w-lg px-5 py-10">
      <h1 className="text-[20px] font-semibold">Create a store</h1>
      <p className="mt-1 text-[13px] text-muted">Each store is a separate business: its own products, orders, customers, and theme.</p>
      <form onSubmit={onSubmit} className="p-card mt-6 space-y-3 p-5">
        {error ? <p className="text-[13px] text-danger">{error}</p> : null}
        <label className="block text-[13px]">
          <span className="mb-1 block font-medium">Store name</span>
          <input name="name" required className="p-input" placeholder="Ada’s Kitchen" />
        </label>
        <label className="block text-[13px]">
          <span className="mb-1 block font-medium">What do you sell?</span>
          <select name="industry" className="p-input">
            {industries.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="block text-[13px]">
          <span className="mb-1 block font-medium">City</span>
          <input name="city" className="p-input" placeholder="Lagos" />
        </label>
        <label className="block text-[13px]">
          <span className="mb-1 block font-medium">Store email</span>
          <input name="email" type="email" className="p-input" placeholder="you@business.com" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[13px]">
            <span className="mb-1 block font-medium">Currency</span>
            <select name="currency" className="p-input" defaultValue="NGN">
              <option>NGN</option>
              <option>USD</option>
              <option>GHS</option>
              <option>KES</option>
              <option>GBP</option>
            </select>
          </label>
          <label className="block text-[13px]">
            <span className="mb-1 block font-medium">Country</span>
            <select name="country_code" className="p-input" defaultValue="NG">
              <option value="NG">Nigeria</option>
              <option value="GH">Ghana</option>
              <option value="KE">Kenya</option>
              <option value="US">United States</option>
              <option value="GB">United Kingdom</option>
            </select>
          </label>
        </div>
        <button type="submit" disabled={saving} className="p-btn p-btn-primary mt-2 h-9 w-full disabled:opacity-50">
          {saving ? "Creating…" : "Create store"}
        </button>
      </form>
    </main>
  );
}
