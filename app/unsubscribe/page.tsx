"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { LegalPage } from "@/components/legal/legal-page";

function UnsubscribeForm() {
  const params = useSearchParams();
  const scope = params.get("s") || "";
  const email = params.get("e") || "";
  const token = params.get("t") || "";
  const [state, setState] = useState<"ready" | "done" | "error">("ready");
  const [message, setMessage] = useState("");

  async function stop() {
    setMessage("");
    const res = await fetch("/api/mail/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope, email, token }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setState("error");
      setMessage(json.error || "Could not unsubscribe.");
      return;
    }
    setState("done");
  }

  return (
    <LegalPage title="Unsubscribe">
      <p>
        {scope === "platform"
          ? "This stops Yangaa launch emails to this address. It does not delete an order."
          : "This stops marketing email from the store. Receipts for orders you already placed can still arrive."}
      </p>
      <p>{email}</p>
      {state === "done" ? <p>You are unsubscribed.</p> : null}
      {state === "error" ? <p>{message}</p> : null}
      {state !== "done" ? (
        <button type="button" className="h-11 rounded-full bg-[#1d2433] px-5 text-sm font-semibold text-white" onClick={() => void stop()}>
          Unsubscribe
        </button>
      ) : null}
    </LegalPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<LegalPage title="Unsubscribe"><p>Loading…</p></LegalPage>}>
      <UnsubscribeForm />
    </Suspense>
  );
}
