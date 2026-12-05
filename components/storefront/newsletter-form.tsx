"use client";

import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { storeFetch } from "@/lib/storefront/client";

export function NewsletterForm() {
  return (
    <Suspense fallback={<div className="mx-auto mt-8 h-12 max-w-md bg-[color:var(--store-surface)]" />}>
      <NewsletterFormInner />
    </Suspense>
  );
}

function NewsletterFormInner() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">("idle");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("saving");
    const res = await storeFetch(
      "/api/shop/newsletter",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) },
      pathname,
    );
    setStatus(res.ok ? "ok" : "error");
  }

  if (status === "ok") {
    return <p className="mt-8 text-[14px] text-[color:var(--store-muted)]">You’re on the list. We’ll write when something new lands.</p>;
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="mx-auto mt-8 max-w-md">
      <div className="flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email"
          className="h-12 flex-1 border border-[color:var(--store-text)] bg-[color:var(--store-bg)] px-3 text-[14px]"
        />
        <button type="submit" disabled={status === "saving"} className="store-btn h-12 disabled:opacity-50">
          {status === "saving" ? "Saving…" : "Join"}
        </button>
      </div>
      {status === "error" ? <p className="mt-2 text-left text-[13px] text-[color:var(--store-muted)]">Could not subscribe. Try again.</p> : null}
    </form>
  );
}
