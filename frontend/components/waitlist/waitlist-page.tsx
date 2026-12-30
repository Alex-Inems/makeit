"use client";

import { FormEvent, useState } from "react";
import { MakeitMark } from "@/components/admin/icons";
import { readJson } from "@/lib/http/json";
import "./waitlist.css";

const FEATURES = [
  {
    title: "Free Online Storefront",
    desktop: "Launch a fully branded online store with zero code.",
    mobile: "Launch a fully branded store with zero code.",
    icon: "store",
  },
  {
    title: "Order Management & Inventory",
    desktop: "Track orders, fulfillment, and stock levels in real time.",
    mobile: "Track orders, fulfillment, and stock in real time.",
    icon: "orders",
  },
  {
    title: "Built-in CRM & Analytics",
    desktop: "Know your customers, repeat buyers, and sales trends.",
    mobile: "Know your customers, repeat buyers, and sales trends.",
    icon: "crm",
  },
] as const;

function FeatureIcon({ name }: { name: (typeof FEATURES)[number]["icon"] }) {
  if (name === "store") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.2 5.4 4h13.2L20 9.2V11a2.2 2.2 0 0 1-4.2.8A2.2 2.2 0 0 1 12 12a2.2 2.2 0 0 1-3.8-.2A2.2 2.2 0 0 1 4 11V9.2Z" />
        <path d="M6 12.4V20h12v-7.6" />
        <path d="M10 20v-4.4h4V20" />
      </svg>
    );
  }
  if (name === "orders") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 4h8v3H8V4Z" />
        <path d="M7 6H5.8A1.8 1.8 0 0 0 4 7.8v11.4A1.8 1.8 0 0 0 5.8 21h12.4A1.8 1.8 0 0 0 20 19.2V7.8A1.8 1.8 0 0 0 18.2 6H17" />
        <path d="M8 12h8M8 16h5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />
    </svg>
  );
}

function DashboardPreview() {
  return (
    <div className="wl-laptop" aria-hidden="true">
      <div className="wl-laptop-bezel">
        <div className="wl-dash">
          <aside className="wl-dash-side">
            <div className="wl-dash-brand">
              <MakeitMark />
              <span>YANGAA</span>
            </div>
            <span className="is-on">Dashboard</span>
            <span>Products</span>
            <span>Orders</span>
            <span>Customers</span>
            <span>Analytics</span>
            <span>Settings</span>
          </aside>
          <div className="wl-dash-main">
            <div className="wl-dash-top">
              <strong>Dashboard</strong>
              <div className="wl-dash-top-actions">
                <span>Notifications</span>
                <em>+ Add Product</em>
              </div>
            </div>
            <div className="wl-dash-grid">
              <section>
                <header>
                  <span>Online Storefront</span>
                  <b>Edit</b>
                </header>
                <div className="wl-dash-products">
                  {[
                    ["/landing/look-fashion.jpg", "Linen Dress", "₦18,000"],
                    ["/landing/look-beauty.jpg", "Glow Serum", "₦8,500"],
                    ["/landing/product-tote.jpg", "Canvas Tote", "₦12,000"],
                    ["/landing/product-ankara.jpg", "Ankara Set", "₦24,000"],
                    ["/landing/gadgets.jpg", "Wireless Buds", "₦16,500"],
                    ["/landing/look-digital.jpg", "Studio Pack", "₦9,000"],
                  ].map(([src, name, price]) => (
                    <figure key={name}>
                      <img src={src} alt="" />
                      <figcaption>
                        <span>{name}</span>
                        <small>{price}</small>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
              <section>
                <header>
                  <span>Order Management</span>
                  <b>View all</b>
                </header>
                <ul className="wl-dash-orders">
                  <li>
                    <span>#1042</span>
                    <em className="ok">Paid</em>
                    <small>24 Jul 2024</small>
                  </li>
                  <li>
                    <span>#1041</span>
                    <em className="wait">Pending</em>
                    <small>23 Jul 2024</small>
                  </li>
                  <li>
                    <span>#1040</span>
                    <em className="ok">Paid</em>
                    <small>22 Jul 2024</small>
                  </li>
                </ul>
                <header>
                  <span>Customer CRM</span>
                </header>
                <div className="wl-dash-stats">
                  <div>
                    <b>480</b>
                    <small>Customers</small>
                  </div>
                  <div>
                    <b>72</b>
                    <small>Repeat</small>
                  </div>
                  <div>
                    <b>360</b>
                    <small>Orders</small>
                  </div>
                </div>
                <div className="wl-dash-chart">
                  <span>Analytics</span>
                  <svg viewBox="0 0 180 48" preserveAspectRatio="none">
                    <path d="M0 36 C20 34 28 22 46 24 C64 26 72 14 92 16 C112 18 124 8 142 12 C158 15 168 10 180 8" />
                  </svg>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WaitlistPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [sellsAlready, setSellsAlready] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, sellsAlready }),
      });
      const json = await readJson<{ error?: string }>(res, {});
      if (!res.ok) {
        setError(json.error || "Could not join the waitlist. Try again.");
        return;
      }
      setDone(true);
    } catch {
      setError("Could not join the waitlist. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wl">
      <header className="wl-nav">
        <a className="wl-brand" href="/waitlist">
          <MakeitMark />
          <span>YANGAA</span>
        </a>
        <a className="wl-aff" href="#join">
          <span className="wl-aff-desktop">Campus Affiliates →</span>
          <span className="wl-aff-mobile">Affiliates →</span>
        </a>
      </header>

      <section className="wl-hero">
        <div className="wl-copy">
          <p className="wl-badge">EARLY ACCESS • FREE AT LAUNCH</p>
          <h1>Your business deserves a store of its own.</h1>
          <p className="wl-lead wl-lead-desktop">
            Get a free online storefront, proper order management, and built-in CRM—all in one place. Join the waitlist for
            premium access on launch.
          </p>
          <p className="wl-lead wl-lead-mobile">
            Free online storefront, order management, and built-in CRM—all in one place.
          </p>

          {done ? (
            <div className="wl-card wl-success" id="join">
              <p className="wl-success-kicker">You&apos;re on the list</p>
              <h2>Premium access is reserved for you.</h2>
              <p>We&apos;ll reach out on WhatsApp and email when Yangaa launches.</p>
            </div>
          ) : (
            <form className="wl-card" id="join" onSubmit={(event) => void onSubmit(event)}>
              <label>
                Full Name
                <input
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="e.g. Chinedu Okafor"
                  autoComplete="name"
                  required
                />
              </label>
              <label>
                Email Address
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@business.com"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                WhatsApp / Phone Number
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+234..."
                  autoComplete="tel"
                  required
                />
              </label>
              <fieldset>
                <legend>Do you currently run a business?</legend>
                <div className="wl-toggle">
                  <button type="button" className={sellsAlready ? "is-on" : ""} onClick={() => setSellsAlready(true)}>
                    Yes, I already sell
                  </button>
                  <button type="button" className={!sellsAlready ? "is-on" : ""} onClick={() => setSellsAlready(false)}>
                    Not yet, launching soon
                  </button>
                </div>
              </fieldset>
              {error ? <p className="wl-error">{error}</p> : null}
              <button className="wl-cta" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Claim Premium Access →"}
              </button>
              <p className="wl-note wl-note-desktop">No credit card required. Early members get priority onboarding.</p>
              <p className="wl-note wl-note-mobile">No credit card required. Priority onboarding on launch.</p>
            </form>
          )}
        </div>
        <DashboardPreview />
      </section>

      <section className="wl-features">
        {FEATURES.map((feature) => (
          <article key={feature.title}>
            <span className="wl-feature-icon">
              <FeatureIcon name={feature.icon} />
            </span>
            <div>
              <h2>{feature.title}</h2>
              <p className="wl-feature-desktop">{feature.desktop}</p>
              <p className="wl-feature-mobile">{feature.mobile}</p>
            </div>
          </article>
        ))}
      </section>

      <p className="wl-foot">yangaa.store</p>
    </main>
  );
}
