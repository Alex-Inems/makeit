"use client";

import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { MarketingBack, MarketingHeader } from "@/components/admin/marketing-ui";

const TYPES = [
  { id: "percentage", title: "Percentage off", copy: "Take 10% or 20% off the order." },
  { id: "fixed_amount", title: "Fixed amount", copy: "Take a naira amount off checkout." },
  { id: "free_shipping", title: "Free shipping", copy: "Remove delivery fees on eligible orders." },
] as const;

export default function NewDiscountPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <NewDiscountForm />
    </Suspense>
  );
}

function NewDiscountForm() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [type, setType] = useState<(typeof TYPES)[number]["id"]>("percentage");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/shop/discounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        code: form.get("code"),
        value_type: type,
        value: type === "free_shipping" ? 0 : Number(form.get("value") || 0),
      }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save coupon");
      return;
    }
    router.push("/dashboard/discounts");
  }

  return (
    <div className="mkt-page">
      <MarketingBack href="/dashboard/discounts">Back to coupons</MarketingBack>
      <MarketingHeader title="Create coupon" subtitle="Pick a discount type, set the code, and share it with shoppers." />
      <form onSubmit={onSubmit} className="mkt-form">
        <div className="mkt-type-grid">
          {TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setType(item.id)}
              className={`mkt-type ${type === item.id ? "is-on" : ""}`}
            >
              <span className="mkt-card-title">{item.title}</span>
              <span className="mkt-card-copy">{item.copy}</span>
            </button>
          ))}
        </div>
        <label className="mkt-field">
          Coupon name
          <input name="title" required placeholder="Launch week" className="mkt-input" />
        </label>
        <label className="mkt-field">
          Code
          <input name="code" required placeholder="SAVE10" className="mkt-input uppercase" />
        </label>
        {type !== "free_shipping" ? (
          <label className="mkt-field">
            {type === "percentage" ? "Percent off" : "Amount off (NGN)"}
            <input name="value" type="number" min="1" defaultValue={type === "percentage" ? 10 : 1000} className="mkt-input" />
          </label>
        ) : null}
        {error ? <p className="text-[14px] text-danger">{error}</p> : null}
        <button type="submit" disabled={saving} className="mkt-cta">
          {saving ? "Saving…" : "Create coupon"}
        </button>
      </form>
    </div>
  );
}
