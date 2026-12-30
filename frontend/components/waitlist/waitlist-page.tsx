"use client";

import { FormEvent, useEffect, useState } from "react";
import { MakeitMark } from "@/components/admin/icons";
import { readJson } from "@/lib/http/json";
import "./waitlist.css";

const FEATURES = [
  {
    title: "Free website",
    desktop: "Launch a branded website for digital and physical products. No code needed.",
    mobile: "A branded website for digital and physical products.",
    icon: "website",
  },
  {
    title: "Free custom subdomain",
    desktop: "Get a link like yourbrand.yangaa.store, ready to share anywhere.",
    mobile: "Example: yourbrand.yangaa.store",
    icon: "domain",
  },
  {
    title: "Digital products",
    desktop: "Sell downloads, courses, and files with instant delivery after payment.",
    mobile: "Sell downloads, courses, and files instantly.",
    icon: "digital",
  },
  {
    title: "Physical products",
    desktop: "Show your catalogue, track stock, and fulfil orders from one dashboard.",
    mobile: "Catalogue, stock, and fulfilment in one place.",
    icon: "physical",
  },
  {
    title: "Orders & inventory",
    desktop: "Track orders, fulfillment, and stock levels in real time.",
    mobile: "Track orders, fulfillment, and stock in real time.",
    icon: "orders",
  },
  {
    title: "Payments & payouts",
    desktop: "Take card, transfer, or pay on delivery, then withdraw to your bank.",
    mobile: "Card, transfer, or pay on delivery, then cash out.",
    icon: "pay",
  },
  {
    title: "Customers & CRM",
    desktop: "Know your customers, repeat buyers, and full order history.",
    mobile: "Know your customers, repeat buyers, and sales.",
    icon: "crm",
  },
  {
    title: "Email marketing",
    desktop: "Send campaigns, automations, and abandoned cart emails to your buyers.",
    mobile: "Campaigns, automations, and abandoned cart emails.",
    icon: "email",
  },
  {
    title: "Coupons & discounts",
    desktop: "Create offers that bring customers back and lift sales.",
    mobile: "Run offers that bring customers back.",
    icon: "coupon",
  },
  {
    title: "Analytics & reports",
    desktop: "See visits, sales, reviews, and which products are moving.",
    mobile: "See visits, sales, reviews, and top products.",
    icon: "analytics",
  },
  {
    title: "Bookings",
    desktop: "Take appointments and bookings from the same website.",
    mobile: "Take appointments and bookings online.",
    icon: "bookings",
  },
  {
    title: "Website templates",
    desktop: "Pick a look, edit pages, and publish a website that matches your brand.",
    mobile: "Pick a look and publish pages that match your brand.",
    icon: "templates",
  },
  {
    title: "Custom domain",
    desktop: "Connect your own web address when you are ready, such as shop.yourbrand.com.",
    mobile: "Connect your own address, like shop.yourbrand.com.",
    icon: "custom",
  },
  {
    title: "WhatsApp selling",
    desktop: "Keep chat one tap away while customers browse and order.",
    mobile: "Keep WhatsApp one tap away while customers order.",
    icon: "chat",
  },
  {
    title: "Subscribers",
    desktop: "Collect emails from people who want updates, then market to them later.",
    mobile: "Collect emails and stay in touch with buyers.",
    icon: "subscribers",
  },
] as const;

function FeatureIcon({ name }: { name: (typeof FEATURES)[number]["icon"] }) {
  if (name === "website") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.5" y="5" width="17" height="14" rx="2" />
        <path d="M3.5 9h17M7 7h.01M10 7h.01" />
      </svg>
    );
  }
  if (name === "domain" || name === "custom") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M3.5 12h17M12 3.5c2.4 2.6 3.6 5.4 3.6 8.5S14.4 17.9 12 20.5C9.6 17.9 8.4 15.1 8.4 12S9.6 6.1 12 3.5Z" />
      </svg>
    );
  }
  if (name === "digital") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 4.5h7.5L19 9v10.5H7V4.5Z" />
        <path d="M14.5 4.5V9H19M9.5 13h5M9.5 16.5h3.5" />
      </svg>
    );
  }
  if (name === "physical") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7Z" />
        <path d="M12 12v8M4 8.5 12 12l8-3.5" />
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
  if (name === "pay") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="M3.5 10h17M7 14.5h4" />
      </svg>
    );
  }
  if (name === "email") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="m4.5 8 7.5 5.5L19.5 8" />
      </svg>
    );
  }
  if (name === "coupon") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5A2.5 2.5 0 0 0 6.5 12 2.5 2.5 0 0 0 4 14.5V18h16v-3.5A2.5 2.5 0 0 0 17.5 12 2.5 2.5 0 0 0 20 9.5V6H4v3.5Z" />
        <path d="M12 8.5v7" />
      </svg>
    );
  }
  if (name === "analytics" || name === "crm") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />
      </svg>
    );
  }
  if (name === "bookings") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5.5" width="16" height="14" rx="2" />
        <path d="M8 3.5v4M16 3.5v4M4 10h16" />
      </svg>
    );
  }
  if (name === "templates") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="4" width="7" height="7" rx="1.4" />
        <rect x="13" y="4" width="7" height="7" rx="1.4" />
        <rect x="4" y="13" width="7" height="7" rx="1.4" />
        <rect x="13" y="13" width="7" height="7" rx="1.4" />
      </svg>
    );
  }
  if (name === "chat") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 18.5 6.2 15A7.5 7.5 0 1 1 9 19.2L5 18.5Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16 19v-1.2A3.8 3.8 0 0 0 12.2 14H7.8A3.8 3.8 0 0 0 4 17.8V19" />
      <circle cx="10" cy="8.5" r="3" />
      <path d="M19 19v-1a3 3 0 0 0-2.2-2.9M16.2 5.6a3 3 0 0 1 0 5.8" />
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
            <div className="wl-dash-url">yourbrand.yangaa.store</div>
            <div className="wl-dash-grid">
              <section>
                <header>
                  <span>Online website</span>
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
  const [count, setCount] = useState(30);
  const [bumped, setBumped] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadCount() {
      const res = await fetch("/api/waitlist", { cache: "no-store" });
      const json = await readJson<{ count?: number }>(res, {});
      if (!cancelled && typeof json.count === "number") setCount(json.count);
    }
    void loadCount();
    const timer = window.setInterval(() => void loadCount(), 12000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void loadCount();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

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
      const json = await readJson<{ error?: string; count?: number }>(res, {});
      if (!res.ok) {
        setError(json.error || "Could not join the waitlist. Try again.");
        return;
      }
      if (typeof json.count === "number") {
        setCount((current) => {
          if (json.count! > current) setBumped(true);
          return json.count!;
        });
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
      </header>

      <section className="wl-hero">
        <div className="wl-copy">
          <p className="wl-badge">EARLY ACCESS • FREE AT LAUNCH</p>
          <p className={`wl-score${bumped ? " is-up" : ""}`} aria-live="polite">
            <strong>{count.toLocaleString("en-NG")}</strong>
            <span>people already on the waitlist</span>
          </p>
          <h1>Your business deserves a website of its own.</h1>
          <p className="wl-lead wl-lead-desktop">
            Sell digital and physical products from a free website with your own subdomain, like yourbrand.yangaa.store.
            Orders, payments, CRM, and email marketing live in one place. Join the waitlist for premium access on launch.
          </p>
          <p className="wl-lead wl-lead-mobile">
            A free website for digital and physical products, with your own subdomain like yourbrand.yangaa.store.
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
