"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import {
  checkoutMethods,
  emptyPay,
  isPaystackCheckoutMethod,
  paymentHint,
  paymentLabel,
  type PaymentMethodId,
  type PublicPay,
  normalizeMethod,
} from "@/lib/shop/payments";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { loadPaystack } from "@/lib/storefront/paystack-inline";
import { StoreAccountCard } from "@/components/storefront/pay-details";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="sf-page sf-checkout">
          <p className="sf-meta">Loading…</p>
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
  const [cart, setCart] = useState<{ total: number; lines: unknown[]; digitalOnly?: boolean } | null>(null);
  const [pay, setPay] = useState<PublicPay>(emptyPay);
  const [methods, setMethods] = useState<PaymentMethodId[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("paystack");
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then((json) => {
        if (!json.customer) {
          router.replace(storeHref(`/account/login?next=${encodeURIComponent("/checkout")}`, pathname));
          return;
        }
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
            setPay(details);
            const next = Array.isArray(json.shop?.payments)
              ? (json.shop.payments as string[]).map(normalizeMethod).filter(Boolean)
              : [];
            let unique = checkoutMethods([...new Set(next)] as PaymentMethodId[], details);
            if (cartJson?.digitalOnly) unique = unique.filter((id) => id !== "cash");
            const preferred =
              unique.find((id) => isPaystackCheckoutMethod(id)) ||
              unique.find((id) => id === "transfer") ||
              unique[0] ||
              "cash";
            setMethods(unique);
            setPaymentMethod(preferred);
            setReady(true);
          }),
      );
  }, [pathname, router]);

  async function openPaystack(orderId: string, confirmation: string) {
    const start = await storeFetch(
      "/api/shop/checkout/start-pay",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId }),
      },
      pathname,
    );
    const started = await start.json();
    if (!start.ok) throw new Error(started.error || "Could not start payment");
    if (started.already_paid) {
      router.push(confirmation);
      return;
    }
    const pop = await loadPaystack();
    pop
      .setup({
        key: started.public_key,
        email: started.email,
        amount: Number(started.amount || cart?.total || 0),
        currency: "NGN",
        ref: String(started.reference),
        ...(started.marketplace && started.subaccount
          ? { subaccount: started.subaccount, bearer: "account" }
          : {}),
        metadata: {
          order_id: orderId,
          payment_method: "paystack",
        },
        callback: (response) => {
          void storeFetch(
            "/api/shop/checkout/paid",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ order_id: orderId, reference: response.reference }),
            },
            pathname,
          ).finally(() => router.push(confirmation));
        },
        onClose: () => router.push(confirmation),
      })
      .openIframe();
  }

  async function onPay() {
    const method = normalizeMethod(paymentMethod) || methods[0];
    if (!method) {
      setSubmitError("This store has not finished setting up payments yet.");
      return;
    }
    if (isPaystackCheckoutMethod(method) && !pay.paystack_public_key && !pay.payment_link) {
      setSubmitError("Online payments are not set up for this store yet.");
      return;
    }
    if (method === "transfer" && !pay.account_number) {
      setSubmitError("This store has not added a transfer account yet.");
      return;
    }
    setSaving(true);
    setSubmitError("");
    const res = await storeFetch(
      "/api/shop/checkout",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payment_method: method }),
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
        await openPaystack(String(json.order.id), confirmation);
        setSaving(false);
        return;
      } catch (error) {
        setSaving(false);
        setSubmitError(error instanceof Error ? error.message : "Could not open payment. You can pay from the order page.");
        router.push(confirmation);
        return;
      }
    }

    if (method === "link" && pay.payment_link) {
      setSaving(false);
      window.location.href = pay.payment_link;
      return;
    }

    setSaving(false);
    router.push(confirmation);
  }

  const method = normalizeMethod(paymentMethod) || methods[0] || "cash";
  const totalLabel = cart ? formatMoney(cart.total) : "";
  const online = isPaystackCheckoutMethod(method);
  const submitLabel = online
    ? saving
      ? "Opening…"
      : totalLabel
        ? `Pay ${totalLabel}`
        : "Pay now"
    : method === "cash"
      ? saving
        ? "Placing order…"
        : "Place order"
      : saving
        ? "Placing order…"
        : "I’ve sent the money";

  const blocked =
    saving ||
    !cart?.lines?.length ||
    !methods.length ||
    (method === "transfer" && !pay.account_number) ||
    (online && !pay.paystack_public_key && !pay.payment_link);

  if (!ready) {
    return (
      <main className="sf-page sf-checkout">
        <p className="sf-meta">Loading…</p>
      </main>
    );
  }

  return (
    <main className="sf-page sf-checkout sf-checkout-pay">
      <h1 className="sf-title">Checkout</h1>
      {cart ? (
        <div className="sf-subtotal">
          <span>Total</span>
          <span>{formatMoney(cart.total)}</span>
        </div>
      ) : null}

      {methods.length ? (
        <fieldset className="sf-pay-methods">
          <legend className="sf-meta">How do you want to pay?</legend>
          {methods.map((id) => (
            <label key={id} className="sf-radio">
              <input
                type="radio"
                name="payment_method"
                checked={method === id}
                onChange={() => setPaymentMethod(id)}
              />
              <span>
                {paymentLabel(id)}
                <span className="sf-radio-hint">{paymentHint(id)}</span>
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="sf-field-error">This store has not finished setting up payments yet.</p>
      )}

      {method === "transfer" ? (
        <StoreAccountCard pay={pay} amount={cart?.total} headline="Transfer to this store account" />
      ) : null}
      {online ? (
        <p className="sf-meta">Card, OPay, Pocket, and bank transfer open in Paystack. Payment goes to this store.</p>
      ) : null}
      {method === "cash" ? <p className="sf-meta">Pay the store when the order arrives.</p> : null}

      {submitError ? (
        <p className="sf-field-error">
          {submitError}{" "}
          {submitError.toLowerCase().includes("phone") || submitError.toLowerCase().includes("account") ? (
            <Link href={storeHref("/account", pathname)}>Update account</Link>
          ) : null}
        </p>
      ) : null}

      <button type="button" className="sf-cta sf-checkout-submit" disabled={blocked} onClick={() => void onPay()}>
        {submitLabel}
      </button>
    </main>
  );
}
