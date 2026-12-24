"use client";

import { useEffect, useState } from "react";
import { checkoutMethods, normalizeMethod, paymentLabel, type PaymentMethodId } from "@/lib/shop/payments";
import type { StoreBrand } from "@/lib/storefront/model";

function announcementLines(brand: StoreBrand) {
  const methods = checkoutMethods(
    (brand.payments || []).map(normalizeMethod).filter(Boolean) as PaymentMethodId[],
    brand.pay,
  ).map(paymentLabel);
  const pay = methods.includes("Pay on delivery")
    ? "Pay on delivery available"
    : methods[0]
      ? `${methods[0]} available`
      : "Secure checkout";
  const delivery = brand.city ? `Delivery from ${brand.city}` : "Fast delivery";
  return [delivery, pay, "Easy returns within 14 days"];
}

export function AnnouncementBar({ brand }: { brand: StoreBrand }) {
  const storageKey = `sf-offer-closed:${brand.handle || brand.name}`;
  const [closed, setClosed] = useState(false);
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const lines = announcementLines(brand);

  useEffect(() => {
    try {
      setClosed(window.sessionStorage.getItem(storageKey) === "1");
    } catch {
      setClosed(false);
    }
  }, [storageKey]);

  useEffect(() => {
    if (lines.length < 2) return;
    let swap = 0;
    const interval = window.setInterval(() => {
      setLeaving(true);
      swap = window.setTimeout(() => {
        setIndex((current) => (current + 1) % lines.length);
        setLeaving(false);
      }, 280);
    }, 2800);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(swap);
    };
  }, [lines.length]);

  if (closed || !brand.name || brand.name === "Store") return null;

  function close() {
    setClosed(true);
    try {
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      /* closing still hides it for this view */
    }
  }

  return (
    <div className="sf-announce" role="region" aria-label="Store offers">
      <p className="sf-announce-text" aria-live="polite">
        <TruckIcon />
        <span className={`sf-announce-line${leaving ? " is-out" : ""}`} key={lines[index]}>
          {lines[index]}
        </span>
      </p>
      <button type="button" className="sf-announce-close" onClick={close} aria-label="Close offers">
        ×
      </button>
    </div>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M3 6.5A1.5 1.5 0 0 1 4.5 5h9A1.5 1.5 0 0 1 15 6.5V8h2.2a1.5 1.5 0 0 1 1.2.6l2.1 2.8a1.5 1.5 0 0 1 .3.9V16a1.5 1.5 0 0 1-1.5 1.5h-.8a2.25 2.25 0 0 1-4.4 0H9.6a2.25 2.25 0 0 1-4.4 0H4.5A1.5 1.5 0 0 1 3 16V6.5Zm12 3V9.5h2.1L19.2 12H15V9.5ZM7.25 17.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm9.5 0a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z"
      />
    </svg>
  );
}
