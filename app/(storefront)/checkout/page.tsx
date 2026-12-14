"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useId, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import {
  checkoutMethods,
  emptyPay,
  isPaystackCheckoutMethod,
  type PaymentMethodId,
  type PublicPay,
  normalizeMethod,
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
        <main className="sf-page sf-checkout">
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
  const ids = { name: useId(), phone: useId(), address: useId() };
  const [cart, setCart] = useState<{
    total: number;
    subtotal: number;
    shipping?: number;
    tax?: number;
    lines: unknown[];
    digitalOnly?: boolean;
  } | null>(null);
  const [methods, setMethods] = useState<PaymentMethodId[]>([]);
  const [pay, setPay] = useState<PublicPay>(emptyPay);
  const [domain, setDomain] = useState("store.local");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ full_name: "", phone: "", address: "", payment_method: "paystack" });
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
            if (cartJson?.digitalOnly) unique = unique.filter((id) => id !== "cash");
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
        pop
          .setup({
            key: pay.paystack_public_key,
            email,
            amount: Number(json.order.total_price || cart?.total || 0),
            currency: "NGN",
            ref: `makeit-${json.order.id}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 100),
            ...(pay.marketplace && pay.paystack_subaccount_code
              ? { subaccount: pay.paystack_subaccount_code, bearer: "account" }
              : {}),
            metadata: {
              order_id: String(json.order.id),
              order_name: String(json.order.name || ""),
              payment_method: "paystack",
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
  const showMethodPicker = methods.length > 1;
  const totalLabel = cart ? formatMoney(cart.total) : "";
  const submitLabel = isPaystackCheckoutMethod(method)
    ? saving
      ? "Opening…"
      : totalLabel
        ? `Pay ${totalLabel}`
        : "Pay now"
    : saving
      ? "Placing order…"
      : method === "transfer"
        ? "Place order"
        : "Place order";

  return (
    <main className="sf-page sf-checkout">
      <header className="sf-checkout-top">
        <h1 className="sf-title">Checkout</h1>
        {cart ? <p className="sf-checkout-total">{formatMoney(cart.total)}</p> : null}
      </header>

      {cart && (Number(cart.shipping) > 0 || Number(cart.tax) > 0) ? (
        <dl className="sf-checkout-breakdown">
          <div>
            <dt>Items</dt>
            <dd>{formatMoney(cart.subtotal)}</dd>
          </div>
          {Number(cart.shipping) > 0 ? (
            <div>
              <dt>Delivery</dt>
              <dd>{formatMoney(cart.shipping || 0)}</dd>
            </div>
          ) : null}
          {Number(cart.tax) > 0 ? (
            <div>
              <dt>Tax</dt>
              <dd>{formatMoney(cart.tax || 0)}</dd>
            </div>
          ) : null}
          <div className="sf-checkout-breakdown-total">
            <dt>Total</dt>
            <dd>{formatMoney(cart.total)}</dd>
          </div>
        </dl>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="sf-checkout-form">
        <div className="sf-checkout-fields">
          <div className={`sf-field${errors.full_name ? " has-error" : ""}`}>
            <label htmlFor={ids.name}>Name</label>
            <input
              id={ids.name}
              name="full_name"
              autoComplete="name"
              value={form.full_name}
              aria-invalid={Boolean(errors.full_name)}
              onBlur={() => validate()}
              onChange={(event) => setForm((current) => ({ ...current, full_name: event.target.value }))}
            />
            {errors.full_name ? <p className="sf-field-error">{errors.full_name}</p> : null}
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
              onBlur={() => validate()}
              onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
            />
            {errors.phone ? <p className="sf-field-error">{errors.phone}</p> : null}
          </div>
          {!cart?.digitalOnly ? (
            <div className={`sf-field${errors.address ? " has-error" : ""}`}>
              <label htmlFor={ids.address}>Address</label>
              <textarea
                id={ids.address}
                name="address"
                autoComplete="street-address"
                value={form.address}
                placeholder="Street, area, city"
                aria-invalid={Boolean(errors.address)}
                onBlur={() => validate()}
                onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
              />
              {errors.address ? <p className="sf-field-error">{errors.address}</p> : null}
            </div>
          ) : null}
        </div>

        {showMethodPicker ? (
          <div className="sf-pay-choices" role="radiogroup" aria-label="Payment">
            {methods.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={form.payment_method === item}
                className={`sf-pay-choice${form.payment_method === item ? " is-on" : ""}`}
                onClick={() => setForm((current) => ({ ...current, payment_method: item }))}
              >
                {paymentLabel(item)}
              </button>
            ))}
          </div>
        ) : null}
        <input type="hidden" name="payment_method" value={form.payment_method} />

        {method === "transfer" ? <PayDetails method="transfer" pay={pay} amount={cart?.total} /> : null}

        {submitError ? <p className="sf-field-error">{submitError}</p> : null}
        <button type="submit" className="sf-cta sf-checkout-submit" disabled={saving || !cart?.lines?.length}>
          {submitLabel}
        </button>
      </form>
    </main>
  );
}
