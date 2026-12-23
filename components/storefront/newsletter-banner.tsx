"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { storeFetch } from "@/lib/storefront/client";
import type { StoreBrand } from "@/lib/storefront/model";

export function NewsletterBanner({ brand }: { brand: StoreBrand }) {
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

  return (
    <section className="sf-news" aria-labelledby="store-newsletter-heading">
      <div className="sf-news-copy">
        <span className="sf-news-icon" aria-hidden="true">
          <MailIcon />
        </span>
        <div>
          <h2 id="store-newsletter-heading">Stay in the Loop</h2>
          <p>Get exclusive deals and updates.</p>
        </div>
      </div>
      {status === "ok" ? (
        <p className="sf-news-done">You’re subscribed.</p>
      ) : (
        <form className="sf-news-form" onSubmit={(event) => void onSubmit(event)}>
          <label className="sf-sr" htmlFor="store-newsletter-email">
            Email
          </label>
          <input
            id="store-newsletter-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email address"
          />
          <button type="submit" className="sf-news-submit" disabled={status === "saving"}>
            {status === "saving" ? "Subscribing…" : "Subscribe"}
          </button>
          {status === "error" ? <p className="sf-news-error">Could not subscribe. Try again.</p> : null}
        </form>
      )}
    </section>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 7.5h16v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.5Z"
      />
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="m4.5 8 7.5 6 7.5-6" />
    </svg>
  );
}
