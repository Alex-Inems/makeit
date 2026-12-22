"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/site-header";

/**
 * Paystack Live / Test Callback URL.
 * Paste https://{your-domain}/payment-success in Paystack → Developers → API configuration.
 */
export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-svh max-w-lg flex-col items-center justify-center bg-background px-6 pt-16 text-center text-ink">
          <SiteHeader />
          <p className="text-[15px] text-muted">Confirming your payment…</p>
        </main>
      }
    >
      <PaymentSuccessInner />
    </Suspense>
  );
}

function PaymentSuccessInner() {
  const params = useSearchParams();
  const [message, setMessage] = useState("Confirming your payment…");

  useEffect(() => {
    const error = params.get("error");
    if (error) {
      setMessage(error === "missing_reference" ? "No payment reference was returned." : error);
      return;
    }
    const reference = String(params.get("reference") || params.get("trxref") || "").trim();
    if (!reference) {
      setMessage("Waiting for Paystack… If you already paid, open your order from the store.");
      return;
    }
    void fetch("/api/paystack/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference }),
    })
      .then(async (res) => {
        const json = (await res.json().catch(() => ({}))) as { error?: string; redirect?: string };
        if (!res.ok) {
          setMessage(json.error || "Could not confirm payment.");
          return;
        }
        if (json.redirect) {
          window.location.href = json.redirect;
          return;
        }
        setMessage("Payment confirmed.");
      })
      .catch(() => setMessage("Could not confirm payment. Check your order page."));
  }, [params]);

  return (
    <main className="mx-auto flex min-h-svh max-w-lg flex-col items-center justify-center bg-background px-6 pt-16 text-center text-ink">
      <SiteHeader />
      <h1 className="text-2xl font-semibold tracking-tight">Payment</h1>
      <p className="mt-3 text-[15px] text-muted">{message}</p>
    </main>
  );
}
