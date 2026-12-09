"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useId, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import { paymentLabel, validPhone } from "@/lib/storefront/model";
import { storeFetch, storeHref } from "@/lib/storefront/client";

const METHODS = ["transfer", "cash", "card"];

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="sf-page">
          <h1 className="sf-title">Checkout</h1>
        </main>
      }
    >
      <CheckoutBody />
    </Suspense>
  );
}

function CheckoutBody() {
  const router = useRouter();
  const pathname = usePathname();
  const ids = {
    name: useId(),
    phone: useId(),
    address: useId(),
  };
  const [cart, setCart] = useState<{ total: number; subtotal: number; lines: unknown[] } | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ full_name: "", phone: "", address: "", payment_method: "transfer" });
  const [errors, setErrors] = useState<{ full_name?: string; phone?: string; address?: string }>({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    void storeFetch("/api/shop/cart", undefined, pathname)
      .then((res) => res.json())
      .then(setCart);
  }, [pathname]);

  function validate(next = form) {
    const result: typeof errors = {};
    if (!next.full_name.trim()) result.full_name = "Name is required";
    if (!validPhone(next.phone)) result.phone = "Enter a valid phone number";
    if (!next.address.trim()) result.address = "Address is required";
    setErrors(result);
    return result;
  }

  function onBlur<K extends keyof typeof form>(key: K) {
    validate();
    void key;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validate();
    if (result.full_name || result.phone || result.address) return;
    setSaving(true);
    setSubmitError("");
    const res = await storeFetch(
      "/api/shop/checkout",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      },
      pathname,
    );
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setSubmitError(json.error || "Could not place order");
      return;
    }
    router.push(storeHref(`/checkout/confirmation?order=${json.order.id}`, pathname));
  }

  return (
    <main className="sf-page">
      <h1 className="sf-title">Checkout</h1>
      <form onSubmit={onSubmit} noValidate>
        <div className={`sf-field${errors.full_name ? " has-error" : ""}`}>
          <label htmlFor={ids.name}>Full name</label>
          <input
            id={ids.name}
            name="full_name"
            autoComplete="name"
            value={form.full_name}
            aria-invalid={Boolean(errors.full_name)}
            aria-describedby={errors.full_name ? `${ids.name}-error` : undefined}
            onBlur={() => onBlur("full_name")}
            onChange={(event) => setForm((current) => ({ ...current, full_name: event.target.value }))}
          />
          {errors.full_name ? (
            <p id={`${ids.name}-error`} className="sf-field-error">
              {errors.full_name}
            </p>
          ) : null}
        </div>
        <div className={`sf-field${errors.phone ? " has-error" : ""}`}>
          <label htmlFor={ids.phone}>Phone</label>
          <input
            id={ids.phone}
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? `${ids.phone}-error` : undefined}
            onBlur={() => onBlur("phone")}
            onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
          />
          {errors.phone ? (
            <p id={`${ids.phone}-error`} className="sf-field-error">
              {errors.phone}
            </p>
          ) : null}
        </div>
        <div className={`sf-field${errors.address ? " has-error" : ""}`}>
          <label htmlFor={ids.address}>Delivery address</label>
          <textarea
            id={ids.address}
            name="address"
            autoComplete="street-address"
            value={form.address}
            aria-invalid={Boolean(errors.address)}
            aria-describedby={errors.address ? `${ids.address}-error` : undefined}
            onBlur={() => onBlur("address")}
            onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
          />
          {errors.address ? (
            <p id={`${ids.address}-error`} className="sf-field-error">
              {errors.address}
            </p>
          ) : null}
        </div>
        <fieldset className="sf-field" style={{ border: 0, padding: 0, marginTop: 20 }}>
          <legend style={{ fontSize: 14, fontWeight: 600 }}>Payment method</legend>
          {METHODS.map((method) => (
            <label key={method} className="sf-radio">
              <input
                type="radio"
                name="payment_method"
                value={method}
                checked={form.payment_method === method}
                onChange={() => setForm((current) => ({ ...current, payment_method: method }))}
              />
              {paymentLabel(method)}
            </label>
          ))}
        </fieldset>
        {submitError ? <p className="sf-field-error">{submitError}</p> : null}
        <button type="submit" className="sf-cta" style={{ marginTop: 24 }} disabled={saving || cart?.lines?.length === 0}>
          {saving ? "Placing order…" : "Place Order"}
        </button>
        <p className="sf-trust">Secure checkout. We only use your details to fulfill this order.{cart ? ` Subtotal ${formatMoney(cart.subtotal || cart.total)}.` : ""}</p>
      </form>
    </main>
  );
}
