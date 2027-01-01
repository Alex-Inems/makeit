"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import {
  checkoutMethods,
  emptyPay,
  isOnlineCheckoutMethod,
  type PaymentMethodId,
  type PublicPay,
  normalizeMethod,
} from "@/lib/shop/payments";
import { offerNote } from "@/lib/storefront/product-type";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";

export default function CheckoutPage() {
  return <CheckoutBody />;
}

function CheckoutBody() {
  const router = useRouter();
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const hrefRef = useRef(storeHref);
  useEffect(() => {
    hrefRef.current = storeHref;
  }, [storeHref]);
  const [total, setTotal] = useState<number | null>(null);
  const [lines, setLines] = useState<Array<{ id?: string; title?: string; quantity?: number; price?: number; product_type?: string | null; is_digital?: boolean | null }>>([]);
  const [orisis, setOrisis] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setOrisis(document.querySelector(".store-app")?.classList.contains("is-store-orisis") ?? false);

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
      setLines(Array.isArray(cart.lines) ? cart.lines : []);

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
          body: JSON.stringify({
            payment_method: online,
            coupon: window.sessionStorage.getItem("yangaa-promo") || "",
          }),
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
    <main className="sf-page sf-checkout">
      <p className="sf-meta">{orisis ? "Access" : "Checkout"}</p>
      <h1 className="sf-title">Pay</h1>
      {lines.length ? (
        <ul>
          {lines.map((line) => (
            <li key={line.id || line.title} className="sf-line">
              <div className="sf-line-body">
                <p className="sf-line-name">
                  {line.title}
                  {orisis ? null : <span className="sf-line-qty"> × {line.quantity || 1}</span>}
                </p>
                {orisis ? <p className="or-access-note">{offerNote(line)}</p> : null}
                <p className="sf-price" style={{ margin: 0 }}>
                  {formatMoney((line.price || 0) * (line.quantity || 1))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="sf-subtotal">
        <span>Total</span>
        <span>{totalLabel || "—"}</span>
      </div>
      {submitError ? (
        <p className="sf-field-error">
          {submitError}{" "}
          {submitError.toLowerCase().includes("empty") ? (
            <Link href={storeHref("/cart", pathname)}>Back to cart</Link>
          ) : (
            <Link href={storeHref("/account", pathname)}>Account</Link>
          )}
        </p>
      ) : (
        <p className="sf-pay-status">Opening the payment page</p>
      )}
      <p className="sf-fine">
        {orisis ? "Nothing is shipped. A download, a stream, or the booking opens after payment. " : null}
        This total is the store price plus Yangaa’s fee. The next page adds the payment fee and shows it before you pay. By continuing you agree to this store’s{" "}
        <Link href={storeHref("/policies/terms-of-service", pathname)}>terms</Link> and{" "}
        <Link href={storeHref("/policies/privacy-policy", pathname)}>privacy notice</Link>.
      </p>
    </main>
  );
}
