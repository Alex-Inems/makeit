"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatMoney } from "@/lib/shop/money";
import {
  checkoutMethods,
  emptyPay,
  isPaystackCheckoutMethod,
  type PaymentMethodId,
  type PublicPay,
  normalizeMethod,
} from "@/lib/shop/payments";
import { digitsOnly } from "@/lib/storefront/model";
import { storeFetch, storeHref } from "@/lib/storefront/client";
import { StoreAccountCard } from "@/components/storefront/pay-details";

type PaystackPop = {
  setup: (opts: {
    key: string;
    email: string;
    amount: number;
    currency?: string;
    ref: string;
    subaccount?: string;
    bearer?: string;
    metadata?: Record<string, string>;
    callback: (response: { reference: string }) => void;
    onClose: () => void;
  }) => { openIframe: () => void };
};

type AccountCustomer = {
  email?: string | null;
  phone?: string | null;
  first_name?: string | null;
  last_name?: string | null;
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
  const [cart, setCart] = useState<{ total: number; lines: unknown[] } | null>(null);
  const [pay, setPay] = useState<PublicPay>(emptyPay);
  const [domain, setDomain] = useState("store.local");
  const [customer, setCustomer] = useState<AccountCustomer | null>(null);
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
        setCustomer(json.customer);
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
            if (!unique.length) unique = ["transfer"];
            // Prefer online when available; otherwise transfer.
            const preferred =
              unique.find((id) => isPaystackCheckoutMethod(id)) ||
              unique.find((id) => id === "transfer") ||
              unique[0];
            setPaymentMethod(preferred);
            if (json.shop?.shop_domain) setDomain(String(json.shop.shop_domain));
            setReady(true);
          }),
      );
  }, [pathname, router]);

  async function onPay() {
    const method = normalizeMethod(paymentMethod) || "transfer";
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
        const pop = await loadPaystack();
        const phone = String(customer?.phone || "");
        const email =
          String(customer?.email || "").trim() ||
          `${digitsOnly(phone)}@orders.${domain}`.toLowerCase();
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

    setSaving(false);
    router.push(confirmation);
  }

  const method = normalizeMethod(paymentMethod) || "transfer";
  const totalLabel = cart ? formatMoney(cart.total) : "";
  const online = isPaystackCheckoutMethod(method);
  const submitLabel = online
    ? saving
      ? "Opening…"
      : totalLabel
        ? `Pay ${totalLabel}`
        : "Pay now"
    : saving
      ? "Placing order…"
      : "I’ve sent the money";

  if (!ready) {
    return (
      <main className="sf-page sf-checkout">
        <p className="sf-meta">Loading…</p>
      </main>
    );
  }

  return (
    <main className="sf-page sf-checkout sf-checkout-pay">
      <StoreAccountCard
        pay={pay}
        amount={cart?.total}
        headline={online ? "Paid to this store account" : "Transfer to this store account"}
      />

      {submitError ? (
        <p className="sf-field-error">
          {submitError}{" "}
          {submitError.toLowerCase().includes("phone") || submitError.toLowerCase().includes("account") ? (
            <Link href={storeHref("/account", pathname)}>Update account</Link>
          ) : null}
        </p>
      ) : null}

      <button
        type="button"
        className="sf-cta sf-checkout-submit"
        disabled={saving || !cart?.lines?.length || !pay.account_number}
        onClick={() => void onPay()}
      >
        {submitLabel}
      </button>
    </main>
  );
}
