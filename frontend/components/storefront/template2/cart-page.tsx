"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import type { CartLine } from "@/lib/storefront/model";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { emptyCart } from "@/lib/storefront/empty";
import { ProductImage } from "@/components/storefront/placeholder";
import { CartRemoveButton } from "@/components/storefront/cart-remove";
import { SwipeToDelete } from "@/components/storefront/swipe-delete";
import { QuantityStepper } from "@/components/storefront/quantity-stepper";

type Cart = {
  lines: CartLine[];
  subtotal: number;
  shipping?: number;
  tax?: number;
  total?: number;
  currency?: string;
};

export default function Template2CartPage() {
  return (
    <Suspense fallback={<CartFallback />}>
      <CartBody />
    </Suspense>
  );
}

function CartFallback() {
  return (
    <main className="sf-page sf-cart">
      <h1 className="sf-sr-only">Cart</h1>
    </main>
  );
}

function CartBody() {
  const pathname = usePathname();
  const previewing = Boolean(useSearchParams().get("preview_template"));
  const storeHref = useStoreHref();
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState("");
  const [promoOpen, setPromoOpen] = useState(false);
  const [promo, setPromo] = useState("");
  const [promoNote, setPromoNote] = useState("");
  const [couponOff, setCouponOff] = useState(0);
  const currency = "NGN";

  async function load() {
    try {
      const res = await storeFetch("/api/shop/cart", undefined, pathname);
      if (!res.ok) throw new Error("offline");
      const json = await res.json();
      setCart(json);
      const count = (json.lines ?? []).reduce((sum: number, line: { quantity: number }) => sum + line.quantity, 0);
      window.dispatchEvent(new CustomEvent("makeit:cart", { detail: { count } }));
      setError("");
    } catch {
      setError("Could not load your cart. Check your connection and try again.");
    }
  }

  useEffect(() => {
    void load();
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then((json) => setSignedIn(Boolean(json.customer)))
      .catch(() => setSignedIn(false));
    const saved = window.sessionStorage.getItem("yangaa-promo") || "";
    if (saved) {
      setPromo(saved);
      void storeFetch("/api/shop/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: saved }) }, pathname)
        .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
        .then(({ ok, json }) => {
          if (!ok) {
            window.sessionStorage.removeItem("yangaa-promo");
            setPromo("");
            setCouponOff(0);
            return;
          }
          setCouponOff(Number(json.coupon?.amount || 0));
          setPromoNote(String(json.coupon?.label || ""));
        })
        .catch(() => undefined);
    }
  }, [pathname]);

  async function update(line: CartLine, quantity: number) {
    await storeFetch(
      "/api/shop/cart",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(quantity < 1 ? { remove_id: line.id } : { line_id: line.id, quantity }),
      },
      pathname,
    );
    await load();
  }

  async function deleteAll() {
    await storeFetch("/api/shop/cart", { method: "DELETE" }, pathname);
    await load();
  }

  async function applyPromo() {
    const code = promo.trim().toUpperCase();
    if (!code) {
      window.sessionStorage.removeItem("yangaa-promo");
      setPromo("");
      setPromoNote("");
      setCouponOff(0);
      return;
    }
    const res = await storeFetch(
      "/api/shop/coupons",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) },
      pathname,
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPromoNote(json.error || "That coupon is not valid.");
      setCouponOff(0);
      return;
    }
    window.sessionStorage.setItem("yangaa-promo", code);
    setPromo(code);
    setCouponOff(Number(json.coupon?.amount || 0));
    setPromoNote(String(json.coupon?.label || "Coupon applied."));
    setPromoOpen(false);
  }

  const lines = cart?.lines ?? [];
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const compareTotal = lines.reduce((sum, line) => {
    const compare = line.compare_at_price && line.compare_at_price > line.price ? line.compare_at_price : line.price;
    return sum + compare * line.quantity;
  }, 0);
  const discount = Math.max(0, compareTotal - (cart?.subtotal ?? 0));
  const payment = Math.max(0, (cart?.total ?? cart?.subtotal ?? 0) - couponOff);
  const checkoutHref = storeHref(signedIn ? "/checkout" : `/account/login?next=${encodeURIComponent("/checkout")}`, pathname);

  return (
    <main className="sf-page sf-cart">
      <header className="sf-look-bar">
        <button
          type="button"
          className="sf-look-back"
          aria-label="Back"
          onClick={() => {
            if (previewing) router.push(storeHref("/", pathname));
            else router.back();
          }}
        >
          <BackIcon />
        </button>
        <h1>Cart</h1>
        <button type="button" className="sf-look-more" aria-label="Cart options" onClick={() => setPromoOpen((open) => !open)}>
          <MoreIcon />
        </button>
      </header>

      {error ? (
        <div className="sf-error">
          <p>{error}</p>
          <button type="button" className="sf-link" onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : !cart ? (
        <p className="sf-meta">Loading cart…</p>
      ) : (
        <>
          <div className="sf-cart-head">
            <h2>Products({count})</h2>
            {lines.length ? (
              <button type="button" className="sf-cart-clear" onClick={() => void deleteAll()}>
                Delete All
              </button>
            ) : null}
          </div>

          {lines.length === 0 ? (
            <div className="sf-empty sf-empty-art">
              <img src={emptyCart.image} alt="" width="640" height="640" />
              <p>{emptyCart.title}</p>
              <Link href={storeHref("/", pathname)} className="sf-link sf-empty-go">
                {emptyCart.action}
              </Link>
            </div>
          ) : (
            <div className="sf-cart-layout">
            <div className="sf-cart-main">
              <ul className="sf-cart-list">
                {lines.map((line) => (
                  <li key={line.id}>
                    <SwipeToDelete onDelete={() => void update(line, 0)}>
                      <div className="sf-cart-item">
                        <div className="sf-cart-thumb">
                          <ProductImage src={line.image} alt={line.image_alt || line.title} />
                        </div>
                        <div className="sf-cart-info">
                          <div className="sf-cart-top">
                            <p className="sf-cart-name">{line.title}</p>
                            <CartRemoveButton label={`Remove ${line.title}`} onClick={() => void update(line, 0)} />
                          </div>
                          {line.variant_title ? <p className="sf-cart-variant">{line.variant_title}</p> : null}
                          <div className="sf-cart-row">
                            <QuantityStepper
                              value={line.quantity}
                              max={line.stock}
                              onChange={(next) => void update(line, next)}
                              tone="shop"
                            />
                            <p className="sf-cart-line-total">Total {formatMoney(line.price * line.quantity, currency)}</p>
                          </div>
                        </div>
                      </div>
                    </SwipeToDelete>
                  </li>
                ))}
              </ul>

              <div className="sf-cart-promo">
                <p>
                  <PromoIcon />
                  {promo ? `Coupon (${promo})` : "Coupon"}
                </p>
                <button type="button" className="sf-cart-promo-btn" onClick={() => setPromoOpen((open) => !open)}>
                  Use coupon
                </button>
              </div>
              {promoOpen ? (
                <form
                  className="sf-cart-promo-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    applyPromo();
                  }}
                >
                  <input
                    value={promo}
                    onChange={(event) => setPromo(event.target.value)}
                    placeholder="Enter coupon code"
                    aria-label="Coupon code"
                  />
                  <button type="submit">Apply</button>
                </form>
              ) : null}
              {promoNote ? <p className="sf-meta">{promoNote}</p> : null}
            </div>

            <aside className="sf-cart-side">
              <div className="sf-cart-totals">
                <p>
                  <span>Total Product Price</span>
                  <strong>{formatMoney(compareTotal || cart.subtotal, currency)}</strong>
                </p>
                <p>
                  <span>Discount</span>
                  <strong>{discount ? `-${formatMoney(discount, currency)}` : formatMoney(0, currency)}</strong>
                </p>
                {couponOff > 0 ? (
                  <p>
                    <span>Coupon</span>
                    <strong>-{formatMoney(couponOff, currency)}</strong>
                  </p>
                ) : null}
                {(cart.shipping ?? 0) > 0 ? (
                  <p>
                    <span>Shipping</span>
                    <strong>{formatMoney(cart.shipping as number, currency)}</strong>
                  </p>
                ) : null}
                {(cart.tax ?? 0) > 0 ? (
                  <p>
                    <span>Tax</span>
                    <strong>{formatMoney(cart.tax as number, currency)}</strong>
                  </p>
                ) : null}
                <p className="sf-cart-pay">
                  <span>Total Payment</span>
                  <strong>{formatMoney(payment, currency)}</strong>
                </p>
              </div>

              <Link href={checkoutHref} className="sf-cta sf-cart-cta">
                Proceed to Payment
              </Link>
            </aside>
            </div>
          )}
        </>
      )}
    </main>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M15 5 8 12l7 7" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="5" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="12" cy="19" r="1.6" />
    </svg>
  );
}

function PromoIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M20.6 13.4 12.7 21a2 2 0 0 1-2.8 0L3 14.1V4h10.1l7.5 7.5a2 2 0 0 1 0 2.9Z" />
      <circle cx="8" cy="8" r="1.2" fill="currentColor" />
    </svg>
  );
}
