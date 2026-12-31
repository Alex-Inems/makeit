"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import type { CartLine } from "@/lib/storefront/model";
import { storeFetch } from "@/lib/storefront/client";
import { useStoreHref } from "@/lib/storefront/use-store-href";
import { emptyCart } from "@/lib/storefront/empty";
import { ProductImage } from "@/components/storefront/placeholder";
import { QuantityStepper } from "@/components/storefront/quantity-stepper";
import Template2CartPage from "@/components/storefront/template2/cart-page";
import { offerKind, offerNote } from "@/lib/storefront/product-type";
import { useStoreTemplate } from "@/lib/storefront/use-store-template";

type Cart = {
  lines: CartLine[];
  subtotal: number;
  currency?: string;
};

export default function CartPage() {
  const template = useStoreTemplate();
  if (template === "2") return <Template2CartPage />;
  return <CartBody />;
}

function CartFallback() {
  return (
    <main className="sf-page">
      <h1 className="sf-title">Cart</h1>
    </main>
  );
}

function CartBody() {
  const pathname = usePathname();
  const storeHref = useStoreHref();
  const [cart, setCart] = useState<Cart | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState("");
  const currency = "NGN";
  const [orisis, setOrisis] = useState(false);

  async function load() {
    try {
      const res = await storeFetch("/api/shop/cart", undefined, pathname);
      if (!res.ok) throw new Error("offline");
      setCart(await res.json());
      setError("");
    } catch {
      setError("Could not load your cart. Check your connection and try again.");
    }
  }

  useEffect(() => {
    setOrisis(document.querySelector(".store-app")?.classList.contains("is-store-orisis") ?? false);
    void load();
    void storeFetch("/api/shop/account", undefined, pathname)
      .then((res) => res.json())
      .then((json) => setSignedIn(Boolean(json.customer)))
      .catch(() => setSignedIn(false));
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

  if (error) {
    return (
      <main className="sf-page">
        <h1 className="sf-title">Cart</h1>
        <div className="sf-error">
          <p>{error}</p>
          <button type="button" className="sf-link" onClick={() => void load()}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!cart) return <CartFallback />;

  return (
    <main className="sf-page">
      <h1 className="sf-title">{orisis ? "Pay" : "Cart"}</h1>
      {(cart.lines ?? []).length === 0 ? (
        <div className="sf-empty sf-empty-art">
          <img src={emptyCart.image} alt="" width="640" height="640" />
          <p>{emptyCart.title}</p>
          <Link href={storeHref("/", pathname)} className="sf-link">
            {emptyCart.action}
          </Link>
        </div>
      ) : (
        <>
          <ul>
            {cart.lines.map((line) => (
              <li key={line.id} className="sf-line">
                <div className="sf-line-media">
                  <ProductImage src={line.image} alt={line.image_alt || line.title} />
                </div>
                <div className="sf-line-body">
                  <p className="sf-line-name">{line.title}</p>
                  <p className="sf-price" style={{ margin: 0 }}>
                    {formatMoney(line.price, currency)}
                  </p>
                  {orisis ? <p className="or-access-note">{offerNote(line)}</p> : null}
                  <div className="sf-line-row">
                    {orisis ? null : (
                      <QuantityStepper
                        value={line.quantity}
                        max={line.stock}
                        onChange={(next) => void update(line, next)}
                      />
                    )}
                    <button type="button" className="sf-icon-btn" aria-label={`Remove ${line.title}`} onClick={() => void update(line, 0)}>
                      <RemoveIcon />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="sf-subtotal">
            <span>Subtotal</span>
            <span>{formatMoney(cart.subtotal, currency)}</span>
          </div>
          <Link
            href={storeHref(signedIn ? "/checkout" : `/account/login?next=${encodeURIComponent("/checkout")}`, pathname)}
            className="sf-cta"
            style={{ marginTop: 16 }}
          >
            {signedIn ? (orisis && cart.lines.every((line) => offerKind(line) === "book") ? "Pay to book" : "Pay") : "Sign in to pay"}
          </Link>
        </>
      )}
    </main>
  );
}

function RemoveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 7h14" />
      <path d="M10 11v6M14 11v6" />
      <path d="M7 7l1 13h8l1-13" />
      <path d="M9 7V5h6v2" />
    </svg>
  );
}
