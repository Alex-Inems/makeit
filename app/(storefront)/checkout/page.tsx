"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useId, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import {
  checkoutMethods,
  emptyPay,
  isPaystackCheckoutMethod,
  paystackChannelsForMethod,
  type PaymentMethodId,
  type PublicPay,
  normalizeMethod,
  paymentHint,
  paymentLabel,
} from "@/lib/shop/payments";
import { digitsOnly, validPhone } from "@/lib/storefront/model";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { PayDetails } from "@/components/storefront/pay-details";

type PaystackPop = {
  setup: (opts: {
    key: string;
    email: string;
    amount: number;
    currency?: string;
    ref: string;
    channels?: string[];
    subaccount?: string;
    bearer?: string;
    metadata?: Record<string, string>;
    callback: (response: { reference: string }) => void;
    onClose: () => void;
  }) => { openIframe: () => void };
};

function loadPaystack() {
  return new Promise<PaystackPop>((resolve, reject) => {
    const existing = (window as Window & { PaystackPop?: PaystackPop }).PaystackPop;
    if (existing) return resolve(existing);
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => {
      const pop = (window as Window & { PaystackPop?: PaystackPop }).PaystackPop;
      if (pop) resolve(pop);
      else reject(new Error("Could not load Paystack"));
    };
    script.onerror = () => reject(new Error("Could not load Paystack"));
    document.head.appendChild(script);
  });
}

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
  const [cart, setCart] = useState<{ total: number; subtotal: number; shipping?: number; lines: unknown[]; digitalOnly?: boolean } | null>(null);
  const [methods, setMethods] = useState<PaymentMethodId[]>(["card", "opay", "transfer", "cash"]);
  const [pay, setPay] = useState<PublicPay>(emptyPay);
  const [domain, setDomain] = useState("store.local");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ full_name: "", phone: "", address: "", payment_method: "transfer" });
  const [errors, setErrors] = useState<{ full_name?: string; phone?: string; address?: string }>({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (!json.customer) {
          router.replace(storeHref(`/account/login?next=${encodeURIComponent("/checkout")}`, pathname));
          return;
        }
        const fullName = [json.customer.first_name, json.customer.last_name].filter(Boolean).join(" ").trim();
        setForm((current) => ({
          ...current,
          full_name: current.full_name || fullName,
          phone: current.phone || String(json.customer.phone || ""),
        }));
      })
      .catch(() => {
        router.replace(storeHref(`/account/login?next=${encodeURIComponent("/checkout")}`, pathname));
      });
    void storeFetch("/api/shop/cart", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        setCart(json);
        return json;
      })
      .then((cartJson) =>
        storeFetch("/api/shop/catalog", undefined, pathname)
          .then((res) => res.json())
          .then((json) => {
            const details = (json.shop?.pay as PublicPay) || emptyPay;
            if (json.shop?.pay) setPay(details);
            const next = Array.isArray(json.shop?.payments)
              ? (json.shop.payments as string[]).map(normalizeMethod).filter(Boolean)
              : [];
            let unique = checkoutMethods([...new Set(next)] as PaymentMethodId[], details);
            // Digital goods unlock only after payment — hide pay-on-delivery.
            if (cartJson?.digitalOnly) unique = unique.filter((id) => id !== "cash");
            if (!unique.length) {
              unique = (["card", "opay", "transfer"] as PaymentMethodId[]).filter(
                (id) => checkoutMethods([id], details).length,
              );
            }
            if (!unique.length) unique = ["transfer"];
            setMethods(unique);
            setForm((current) =>
              unique.includes(current.payment_method as PaymentMethodId)
                ? current
                : { ...current, payment_method: unique[0] },
            );
            if (json.shop?.shop_domain) setDomain(String(json.shop.shop_domain));
          }),
      );
  }, [pathname, router]);

  function validate(next = form) {
    const result: typeof errors = {};
    if (!next.full_name.trim()) result.full_name = "Name is required";
    if (!validPhone(next.phone)) result.phone = "Enter a valid phone number";
    if (!cart?.digitalOnly && !next.address.trim()) result.address = "Address is required";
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
    const method = normalizeMethod(form.payment_method) || "transfer";
    if (isPaystackCheckoutMethod(method)) {
      if (!pay.paystack_public_key && !pay.payment_link) {
        setSubmitError("Online payments are not set up for this store yet.");
        return;
      }
      if (pay.marketplace && !pay.paystack_subaccount_code) {
        setSubmitError("This store has not finished linking a payout account.");
        return;
      }
    }
    if (method === "link" && !pay.payment_link) {
      setSubmitError("This store has not added a payment link yet.");
      return;
    }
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
    if (!res.ok) {
      setSaving(false);
      if (json.login_required) {
        router.replace(storeHref(`/account/login?next=${encodeURIComponent("/checkout")}`, pathname));
        return;
      }
      setSubmitError(json.error || "Could not place order");
      return;
    }
    const confirmation = storeHref(`/checkout/confirmation?order=${json.order.id}`, pathname);

    if (isPaystackCheckoutMethod(method) && pay.paystack_public_key) {
      try {
        const pop = await loadPaystack();
        const email = `${digitsOnly(form.phone)}@orders.${domain}`.toLowerCase();
        const channels = paystackChannelsForMethod(method);
        pop
          .setup({
            key: pay.paystack_public_key,
            email,
            amount: Number(json.order.total_price || cart?.total || 0),
            currency: "NGN",
            ref: `makeit-${json.order.id}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 100),
            ...(channels ? { channels } : {}),
            ...(pay.marketplace && pay.paystack_subaccount_code
              ? { subaccount: pay.paystack_subaccount_code, bearer: "account" }
              : {}),
            metadata: {
              order_id: String(json.order.id),
              order_name: String(json.order.name || ""),
              payment_method: method,
            },
            callback: (response) => {
              void storeFetch(
                "/api/shop/checkout/paid",
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ order_id: json.order.id, reference: response.reference }),
                },
                pathname,
              ).finally(() => router.push(confirmation));
            },
            onClose: () => router.push(confirmation),
          })
          .openIframe();
        setSaving(false);
        return;
      } catch {
        setSaving(false);
        setSubmitError("Could not open payment. You can pay from the order page.");
        router.push(confirmation);
        return;
      }
    }

    if (method === "link" && pay.payment_link) {
      window.location.href = pay.payment_link;
      return;
    }

    setSaving(false);
    router.push(confirmation);
  }

  const method = normalizeMethod(form.payment_method) || "transfer";
  const submitLabel =
    isPaystackCheckoutMethod(method) || method === "link"
      ? saving
        ? "Opening payment…"
        : "Place order and pay"
      : saving
        ? "Placing order…"
        : "Place Order";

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
        {cart?.digitalOnly ? (
          <p className="sf-meta" style={{ marginTop: 16 }}>
            Digital order — no delivery address needed. Downloads unlock after payment.
          </p>
        ) : (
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
        )}
        <fieldset className="sf-field" style={{ border: 0, padding: 0, marginTop: 20 }}>
          <legend style={{ fontSize: 14, fontWeight: 600 }}>Payment method</legend>
          {methods.map((item) => (
            <label key={item} className="sf-radio">
              <input
                type="radio"
                name="payment_method"
                value={item}
                checked={form.payment_method === item}
                onChange={() => setForm((current) => ({ ...current, payment_method: item }))}
              />
              <span>
                <span>{paymentLabel(item)}</span>
                <span className="sf-radio-hint">{paymentHint(item)}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <PayDetails method={method} pay={pay} amount={cart?.total} />
        {submitError ? <p className="sf-field-error">{submitError}</p> : null}
        <button type="submit" className="sf-cta" style={{ marginTop: 24 }} disabled={saving || cart?.lines?.length === 0}>
          {submitLabel}
        </button>
        <p className="sf-trust">
          Secure checkout. We only use your details to fulfill this order.
          {cart ? ` Subtotal ${formatMoney(cart.subtotal || cart.total)}.` : ""}
        </p>
      </form>
    </main>
  );
}
