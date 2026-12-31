"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import {
  checkoutMethods,
  emptyPay,
  isOnlineCheckoutMethod,
  paymentHint,
  paymentLabel,
  type PaymentMethodId,
  type PublicPay,
  normalizeMethod,
} from "@/lib/shop/payments";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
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
  const storeHref = useStoreHref();
  const [cart, setCart] = useState<{ total: number; lines: unknown[]; digitalOnly?: boolean } | null>(null);
  const [pay, setPay] = useState<PublicPay>(emptyPay);
  const [methods, setMethods] = useState<PaymentMethodId[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("bachs");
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
              unique.find((id) => isOnlineCheckoutMethod(id)) ||
              unique.find((id) => id === "transfer") ||
              unique[0] ||
              "cash";
            setMethods(unique);
            setPaymentMethod(preferred);
            setReady(true);
          }),
      );
  }, [pathname, router]);

  async function onPay() {
    const method = normalizeMethod(paymentMethod) || methods[0];
    if (!method) {
      setSubmitError("This store has not finished setting up payments yet.");
      return;
    }
    if (isOnlineCheckoutMethod(method) && !pay.marketplace) {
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

    if (isOnlineCheckoutMethod(method) && pay.marketplace) {
      if (json.checkout_url) {
        window.location.href = String(json.checkout_url);
        return;
      }
      try {
        const start = await storeFetch(
          "/api/shop/checkout/start-pay",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ order_id: json.order.id }),
          },
          pathname,
        );
        const started = await start.json();
        if (!start.ok) throw new Error(started.error || "Could not start payment");
        if (started.already_paid) {
          router.push(confirmation);
          return;
        }
        if (started.checkout_url) {
          window.location.href = String(started.checkout_url);
          return;
        }
        router.push(confirmation);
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
  const online = isOnlineCheckoutMethod(method);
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
    (online && !pay.marketplace);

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
        <p className="sf-meta">Card, transfer, and wallets open on the secure checkout page. Yangaa collects this payment for the store.</p>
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

      <p className="sf-fine">
        You pay {totalLabel || "the total shown above"}. That is the full amount. No card or transfer fee is added on top.
        {online
          ? " Yangaa collects this payment for the store. The payment page shows the provider. No processing fee is added on top of this total."
          : method === "cash"
            ? " You pay the store when the order arrives."
            : " You send this total to the store. Yangaa does not collect that transfer."}{" "}
        By continuing you agree to this store’s{" "}
        <Link href={storeHref("/policies/terms-of-service", pathname)}>terms</Link> and{" "}
        <Link href={storeHref("/policies/privacy-policy", pathname)}>privacy notice</Link>. You can stop marketing email from the link in those emails or from your account.
      </p>

      <button type="button" className="sf-cta sf-checkout-submit" disabled={blocked} onClick={() => void onPay()}>
        {submitLabel}
      </button>
    </main>
  );
}
