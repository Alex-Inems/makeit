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
                    <button type="button" className="sf-icon-btn sf-line-remove" aria-label={`Remove ${line.title}`} onClick={() => void update(line, 0)}>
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
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 3.5h6a1 1 0 0 1 .96.73L16.5 6H20a1 1 0 1 1 0 2h-.7l-.8 11.1A2 2 0 0 1 16.5 21h-9a2 2 0 0 1-2-1.9L4.7 8H4a1 1 0 0 1 0-2h3.5l.54-1.77A1 1 0 0 1 9 3.5Zm.3 2.5h5.4l-.2-.7H9.5l-.2.7ZM7.7 8l.75 10.5a.5.5 0 0 0 .5.5h6.1a.5.5 0 0 0 .5-.5L16.3 8H7.7ZM10 10.2a.8.8 0 0 1 .8.8v5a.8.8 0 1 1-1.6 0v-5a.8.8 0 0 1 .8-.8Zm4 0a.8.8 0 0 1 .8.8v5a.8.8 0 1 1-1.6 0v-5a.8.8 0 0 1 .8-.8Z"
      />
    </svg>
  );
}
