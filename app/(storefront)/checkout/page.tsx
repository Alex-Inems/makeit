"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import {
  checkoutMethods,
  emptyPay,
  isOnlineCheckoutMethod,
  type PaymentMethodId,
  type PublicPay,
  normalizeMethod,
} from "@/lib/shop/payments";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="sf-page sf-checkout">
          <p className="sf-meta">Opening payment…</p>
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
  const hrefRef = useRef(storeHref);
  hrefRef.current = storeHref;
  const [total, setTotal] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function start() {
      const accountRes = await storeFetch("/api/shop/account", undefined, pathname);
      const account = await accountRes.json().catch(() => ({}));
      if (cancelled) return;
      if (!account.customer) {
        router.replace(hrefRef.current(`/account/login?next=${encodeURIComponent("/checkout")}`, pathname));
        return;
      }

      const cartRes = await storeFetch("/api/shop/cart", undefined, pathname);
      const cart = await cartRes.json().catch(() => ({}));
      if (cancelled) return;
      if (!cart?.lines?.length) {
        setTotal(null);
        setSubmitError("Your cart is empty.");
        return;
      }
      setTotal(Number(cart.total) || 0);

      const catalogRes = await storeFetch("/api/shop/catalog", undefined, pathname);
      const catalog = await catalogRes.json().catch(() => ({}));
      if (cancelled) return;
      const pay = (catalog.shop?.pay as PublicPay) || emptyPay;
      const next = Array.isArray(catalog.shop?.payments)
        ? (catalog.shop.payments as string[]).map(normalizeMethod).filter(Boolean)
        : [];
      const methods = checkoutMethods([...new Set(next)] as PaymentMethodId[], pay);
      const online = methods.find((id) => isOnlineCheckoutMethod(id));
      if (!online || !pay.marketplace) {
        setSubmitError("This store is not taking online payments yet.");
        return;
      }

      const res = await storeFetch(
        "/api/shop/checkout",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payment_method: online }),
        },
        pathname,
      );
      const json = await res.json().catch(() => ({}));
      if (cancelled) return;
      if (!res.ok) {
        if (json.login_required) {
          router.replace(hrefRef.current(`/account/login?next=${encodeURIComponent("/checkout")}`, pathname));
          return;
        }
        setSubmitError(json.error || "Could not open payment.");
        return;
      }

      if (json.checkout_url) {
        window.location.href = String(json.checkout_url);
        return;
      }

      const startPay = await storeFetch(
        "/api/shop/checkout/start-pay",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_id: json.order.id }),
        },
        pathname,
      );
      const started = await startPay.json().catch(() => ({}));
      if (cancelled) return;
      const confirmation = hrefRef.current(`/checkout/confirmation?order=${json.order.id}`, pathname);
      if (!startPay.ok) {
        setSubmitError(started.error || "Could not open payment.");
        router.push(confirmation);
        return;
      }
      if (started.already_paid) {
        router.push(confirmation);
        return;
      }
      if (started.checkout_url) {
        window.location.href = String(started.checkout_url);
        return;
      }
      router.push(confirmation);
    }

    void start().catch(() => {
      if (!cancelled) {
        setSubmitError("Could not open payment.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  const totalLabel = total === null ? "" : formatMoney(total);

  return (
    <main className="sf-page sf-checkout sf-checkout-pay">
      <h1 className="sf-title">Checkout</h1>
      {totalLabel ? (
        <div className="sf-subtotal">
          <span>Total</span>
          <span>{totalLabel}</span>
        </div>
      ) : null}
      {submitError ? (
        <p className="sf-field-error">
          {submitError}{" "}
          {submitError.toLowerCase().includes("phone") || submitError.toLowerCase().includes("account") ? (
            <Link href={storeHref("/account", pathname)}>Update account</Link>
          ) : null}
          {submitError.toLowerCase().includes("empty") ? (
            <Link href={storeHref("/cart", pathname)}>Back to cart</Link>
          ) : null}
        </p>
      ) : (
        <p className="sf-meta">Opening payment…</p>
      )}
      <p className="sf-fine">
        You pay {totalLabel || "the total in your cart"}. That price already includes the store’s price, Yangaa’s fee, and the payment fee. Yangaa collects this payment for the store.
        The payment page shows the provider. By continuing you agree to this store’s{" "}
        <Link href={storeHref("/policies/terms-of-service", pathname)}>terms</Link> and{" "}
        <Link href={storeHref("/policies/privacy-policy", pathname)}>privacy notice</Link>.
      </p>
    </main>
  );
}
