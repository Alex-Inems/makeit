"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { StoreBrand } from "@/lib/storefront/model";
import { whatsappHref } from "@/lib/storefront/model";
import { checkoutMethods, normalizeMethod, paymentLabel, type PaymentMethodId } from "@/lib/shop/payments";
import { brandCopy, DEFAULT_DELIVERY, DEFAULT_PAYMENTS, emptyStoreBrand } from "@/lib/storefront/defaults";
import { storeFetch, storeHref, currentStoreSlug } from "@/lib/storefront/client";
import { readOfflineCatalog, writeOfflineCatalog } from "@/lib/storefront/offline-catalog";
import { storeInitial, themeVars } from "@/lib/storefront/theme";
import { AnnouncementBar } from "./announcement-bar";
import { ProductCard } from "./product-card";
import { WhatsAppWidget } from "./whatsapp-widget";

export { ProductCard };

export function StoreChrome({ children, brand }: { children: React.ReactNode; brand?: StoreBrand | null }) {
  return (
    <Suspense fallback={<div className="sf-shell">{children}</div>}>
      <StoreChromeInner brand={brand}>{children}</StoreChromeInner>
    </Suspense>
  );
}

function StoreChromeInner({ children, brand }: { children: React.ReactNode; brand?: StoreBrand | null }) {
  const pathname = usePathname();
  const [live, setLive] = useState<StoreBrand | null>(brand ?? null);
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");
  const [dashboardUrl, setDashboardUrl] = useState("");
  const href = (path: string) => storeHref(path, pathname);
  const shop = live ?? brand ?? emptyStoreBrand;

  const storeHandle = shop.handle || null;

  useEffect(() => {
    const cacheKey = storeHandle || currentStoreSlug(pathname) || "store";
    const cached = readOfflineCatalog(cacheKey);
    if (cached?.shop) {
      setLive((current) => {
        const base = current ?? emptyStoreBrand;
        return {
          ...base,
          name: cached.shop?.name || base.name,
          handle: cached.shop?.handle || base.handle || storeHandle,
          currency: cached.shop?.currency || base.currency || "NGN",
          brand_color: cached.shop?.brand_color ?? base.brand_color,
          logo_url: cached.shop?.logo_url || base.logo_url,
          phone: cached.shop?.phone || base.phone,
          tagline: cached.shop?.tagline || base.tagline,
          description: cached.shop?.description || base.description,
          banner_url: cached.shop?.banner_url || base.banner_url,
          video_url: cached.shop?.video_url || base.video_url,
          video_poster_url: cached.shop?.video_poster_url || base.video_poster_url,
          cta_label: cached.shop?.cta_label || base.cta_label,
          cta_url: cached.shop?.cta_url || base.cta_url,
          hero_style: "classic",
          city: cached.shop?.city ?? base.city,
          email: cached.shop?.email ?? base.email,
          payments: cached.shop?.payments || base.payments,
          pay: cached.shop?.pay || base.pay,
        };
      });
    }

    void storeFetch("/api/shop/owner-access", undefined, pathname, storeHandle)
      .then((res) => res.json())
      .then((json) => {
        if (json?.owner && json.dashboard_url) setDashboardUrl(String(json.dashboard_url));
        else setDashboardUrl("");
      })
      .catch(() => {
        // Same-origin fallback while cookies settle after signup.
        const app = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
        if (app) setDashboardUrl(`${app}/admin`);
      });
    void storeFetch("/api/shop/catalog", undefined, pathname, storeHandle)
      .then(async (res) => {
        if (!res.ok) throw new Error("offline");
        return res.json();
      })
      .then((json) => {
        if (json.shop) {
          setLive((current) => {
            const base = current ?? emptyStoreBrand;
            return {
              name: json.shop.name || base.name,
              handle: json.shop.handle || base.handle || storeHandle,
              currency: json.shop.currency || "NGN",
              brand_color: json.shop.brand_color,
              logo_url: json.shop.logo_url,
              phone: json.shop.phone || json.shop.whatsapp || base.phone,
              tagline: json.shop.tagline || "",
              description: json.shop.description || "",
              banner_url: json.shop.banner_url || "",
              video_url: json.shop.video_url || "",
              video_poster_url: json.shop.video_poster_url || "",
              cta_label: json.shop.cta_label || "Shop products",
              cta_url: json.shop.cta_url || "#products",
              hero_style: "classic",
              city: json.shop.city || null,
              email: json.shop.email || null,
              payments: json.shop.payments || base.payments,
              pay: json.shop.pay || base.pay,
            };
          });
          writeOfflineCatalog(cacheKey, {
            savedAt: Date.now(),
            shop: json.shop,
            products: json.products,
            collections: json.collections,
          });
        }
        // Only surface a hard error when we have no SSR/cached brand to show.
        if (json.error && !brand?.name && !cached?.shop) setError(json.error);
        else setError("");
      })
      .catch(() => {
        if (!brand?.name && !cached?.shop) {
          setError("Could not load this store. Check your connection and try again.");
        } else {
          setError("");
        }
      });
    void storeFetch("/api/shop/cart", undefined, pathname, storeHandle)
      .then((res) => res.json())
      .then((json) => setCount((json.lines ?? []).reduce((sum: number, line: { quantity: number }) => sum + line.quantity, 0)))
      .catch(() => undefined);
    void storeFetch(
      "/api/shop/visit",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathname || "/" }),
      },
      pathname,
      storeHandle,
    ).catch(() => undefined);
    function onCart(event: Event) {
      const next = (event as CustomEvent<{ count?: number }>).detail?.count;
      if (typeof next === "number") setCount(next);
    }
    window.addEventListener("makeit:cart", onCart);
    return () => window.removeEventListener("makeit:cart", onCart);
  }, [pathname, storeHandle, brand?.name]);

  const whatsapp = whatsappHref(shop.phone);
  const copy = brandCopy(shop);
  const payments = checkoutMethods(
    shop.payments.map(normalizeMethod).filter(Boolean) as PaymentMethodId[],
    shop.pay,
  )
    .map(paymentLabel)
    .join(", ");

  return (
    <div className="store-app" style={themeVars(shop.brand_color)}>
      <div className="sf-shell">
      <AnnouncementBar brand={shop} />
      <header className="sf-header">
        <div className="sf-header-inner">
          <Link href={href("/")} className="sf-brand">
            {shop.logo_url ? (
              <img src={shop.logo_url} alt={shop.name} className="sf-logo" />
            ) : (
              <span className="sf-logo-initial" aria-hidden="true">
                {storeInitial(shop.name)}
              </span>
            )}
            <span className="sf-store-name">{shop.name}</span>
          </Link>
          <div className="sf-header-actions">
            {dashboardUrl ? (
              <a href={dashboardUrl} className="sf-dash-link" aria-label="Dashboard">
                Dashboard
              </a>
            ) : null}
            <Link href={href("/account/login?next=/account")} className="sf-icon-btn" aria-label="Account">
              <AccountIcon />
            </Link>
            <Link href={href("/saved")} className="sf-icon-btn" aria-label="Saved">
              <SaveIcon />
            </Link>
            <Link href={href("/cart")} className="sf-icon-btn sf-cart-btn" aria-label="Cart">
              <CartIcon />
              {count > 0 ? <span className="sf-cart-badge">{count > 99 ? "99+" : count}</span> : null}
            </Link>
          </div>
        </div>
      </header>
      {error ? (
        <p className="sf-error" style={{ minHeight: 0, padding: "12px 16px" }}>
          {error}{" "}
          <button type="button" className="sf-link" onClick={() => window.location.reload()}>
            Try again
          </button>
        </p>
      ) : null}
      <div className="sf-main">{children}</div>
      <footer className="sf-footer">
        <div className="sf-footer-grid">
          <div className="sf-footer-brand">
            <Link href={href("/")} className="sf-brand">
              {shop.logo_url ? (
                <img src={shop.logo_url} alt="" className="sf-logo" />
              ) : (
                <span className="sf-logo-initial" aria-hidden="true">
                  {storeInitial(shop.name)}
                </span>
              )}
              <span className="sf-store-name">{shop.name}</span>
            </Link>
            <p className="sf-footer-tagline">{copy.tagline}</p>
            {shop.city ? <p className="sf-footer-note">Ships from {shop.city}</p> : null}
          </div>

          <nav className="sf-footer-col" aria-label="Shop">
            <h2>Shop</h2>
            <Link href={href("/")}>Home</Link>
            <Link href={href("/account/login?next=/account")}>Account</Link>
            <Link href={href("/saved")}>Saved</Link>
            <Link href={href("/cart")}>Cart</Link>
          </nav>

          <nav className="sf-footer-col" aria-label="Policies">
            <h2>Policies</h2>
            <Link href={href("/policies/refund-policy")}>Returns</Link>
            <Link href={href("/policies/privacy-policy")}>Privacy</Link>
            <Link href={href("/policies/terms-of-service")}>Terms</Link>
            <Link href={href("/policies/shipping-policy")}>Delivery</Link>
            <Link href={href("/policies/contact-information")}>Contact</Link>
            <Link href={href("/policies/legal-notice")}>Legal</Link>
          </nav>

          <div className="sf-footer-col">
            <h2>Help</h2>
            {whatsapp ? (
              <a href={whatsapp} rel="noopener noreferrer">
                Chat on WhatsApp
              </a>
            ) : null}
            {shop.email ? <a href={`mailto:${shop.email}`}>{shop.email}</a> : null}
            <dl className="sf-footer-facts">
              <div>
                <dt>Payments</dt>
                <dd>{payments || DEFAULT_PAYMENTS}</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>{DEFAULT_DELIVERY}</dd>
              </div>
            </dl>
          </div>
        </div>
        <div className="sf-footer-bottom">
          <p>© {new Date().getFullYear()} {shop.name}</p>
        </div>
      </footer>
      </div>
      <WhatsAppWidget phone={shop.phone} storeName={shop.name} />
    </div>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 8h12l-1 12H7L6 8Z" />
      <path d="M9 8V7a3 3 0 0 1 6 0v1" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 4h10v16l-5-3.2L7 20V4Z" />
    </svg>
  );
}

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19c1.8-3.2 4-4.8 6.5-4.8S16.7 15.8 18.5 19" />
    </svg>
  );
}
