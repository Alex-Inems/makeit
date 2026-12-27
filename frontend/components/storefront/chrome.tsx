"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { StoreBrand } from "@/lib/storefront/model";
import { checkoutMethods, normalizeMethod, paymentLabel, type PaymentMethodId } from "@/lib/shop/payments";
import { MakeitMark } from "@/components/admin/icons";
import { brandCopy, DEFAULT_DELIVERY, emptyStoreBrand } from "@/lib/storefront/defaults";
import { storeFetch, storeHref, currentStoreSlug } from "@/lib/storefront/client";
import { readOfflineCatalog, writeOfflineCatalog } from "@/lib/storefront/offline-catalog";
import { isStoreTabActive, storeLook } from "@/lib/storefront/nav";
import { useStoreTemplate } from "@/lib/storefront/use-store-template";
import type { StoreTemplateId } from "@/lib/storefront/template";
import { storeInitial, themeVars } from "@/lib/storefront/theme";
import { AnnouncementBar } from "./announcement-bar";
import { ProductCard } from "./product-card";
import { WhatsAppWidget } from "./whatsapp-widget";

export { ProductCard };

export function StoreChrome({
  children,
  brand,
  template = "1",
}: {
  children: React.ReactNode;
  brand?: StoreBrand | null;
  template?: StoreTemplateId;
}) {
  return (
    <Suspense fallback={<div className="sf-shell">{children}</div>}>
      <StoreChromeInner brand={brand} template={template}>
        {children}
      </StoreChromeInner>
    </Suspense>
  );
}

function StoreChromeInner({
  children,
  brand,
  template: initialTemplate = "1",
}: {
  children: React.ReactNode;
  brand?: StoreBrand | null;
  template?: StoreTemplateId;
}) {
  const pathname = usePathname();
  const template = useStoreTemplate(initialTemplate) || initialTemplate;
  const look = storeLook(pathname || "/");
  const template2 = template === "2";
  const [live, setLive] = useState<StoreBrand | null>(brand ?? null);
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");
  const [dashboardUrl, setDashboardUrl] = useState("");
  const [topHeight, setTopHeight] = useState(96);
  const topRef = useRef<HTMLDivElement>(null);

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
          hero_style: cached.shop?.hero_style === "promo" ? "promo" : base.hero_style,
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
              hero_style: json.shop.hero_style === "promo" ? "promo" : "classic",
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

  useEffect(() => {
    const node = topRef.current;
    if (!node) return;
    const apply = () => setTopHeight(node.offsetHeight);
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => observer.disconnect();
  }, [shop.name, template2, look]);

  const copy = brandCopy(shop);
  const payMethods = checkoutMethods(
    shop.payments.map(normalizeMethod).filter(Boolean) as PaymentMethodId[],
    shop.pay,
  );
  const shownPay = payMethods.length ? payMethods : (["transfer", "cash"] as PaymentMethodId[]);
  const yangaaHome = (process.env.NEXT_PUBLIC_APP_URL || "https://www.yangaa.store").replace(/\/$/, "");

  return (
    <div
      className={`store-app${template2 ? ` is-template-2 is-look-${look}` : ""}`}
      style={{ ...themeVars(shop.brand_color), ["--sf-top" as string]: `${topHeight}px` }}
    >
      <div ref={topRef} className="sf-topbar">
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
      </div>
      <div className="sf-shell">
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
        <div className="sf-footer-top">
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
          </div>

          <nav className="sf-footer-links" aria-label="Policies">
            <Link href={href("/policies/refund-policy")}><FootIcon kind="returns" />Returns</Link>
            <Link href={href("/policies/privacy-policy")}><FootIcon kind="privacy" />Privacy</Link>
            <Link href={href("/policies/terms-of-service")}><FootIcon kind="terms" />Terms</Link>
            <Link href={href("/policies/shipping-policy")}><FootIcon kind="delivery" />Delivery</Link>
            <Link href={href("/policies/contact-information")}><FootIcon kind="contact" />Contact</Link>
            <Link href={href("/policies/legal-notice")}><FootIcon kind="legal" />Legal</Link>
          </nav>
        </div>
        <div className="sf-footer-meta">
          <ul className="sf-footer-logos">
            {shownPay.map((id) => (
              <li key={id}>
                <PayLogo id={id} />
                <span>{paymentLabel(id)}</span>
              </li>
            ))}
          </ul>
          <p><FootIcon kind="delivery" />{DEFAULT_DELIVERY}</p>
        </div>
        <div className="sf-footer-bottom">
          <p>© {new Date().getFullYear()} {shop.name}</p>
          <a className="sf-footer-yangaa" href={yangaaHome}>
            <MakeitMark />
            Yangaa
          </a>
        </div>
      </footer>
      </div>
      {template2 && look === "home" ? (
      <nav className="sf-float-nav" aria-label="Store">
        <Link href={href("/")} className={`sf-float-home${isStoreTabActive("/", pathname) ? " is-on" : ""}`}>
          <TabHome />
          Home
        </Link>
        <Link href={href("/cart")} className={`sf-float-icon sf-cart-btn${isStoreTabActive("/cart", pathname) ? " is-on" : ""}`} aria-label="Cart">
          <TabCart />
          {count > 0 ? <span className="sf-cart-badge">{count > 99 ? "99+" : count}</span> : null}
        </Link>
        <Link href={href("/saved")} className={`sf-float-icon${isStoreTabActive("/saved", pathname) ? " is-on" : ""}`} aria-label="Saved">
          <TabSaved />
        </Link>
        <Link href={href("/account/login?next=/account")} className={`sf-float-icon${isStoreTabActive("/account", pathname) ? " is-on" : ""}`} aria-label="Account">
          <TabAccount />
        </Link>
      </nav>
      ) : (
      <nav className="sf-tabbar" aria-label="Store">
        <Link href={href("/")} className={isStoreTabActive("/", pathname) ? "is-on" : ""}>
          <TabHome />
          Home
        </Link>
        <Link href={href("/saved")} className={isStoreTabActive("/saved", pathname) ? "is-on" : ""}>
          <TabSaved />
          Saved
        </Link>
        <Link href={href("/cart")} className={`sf-cart-btn${isStoreTabActive("/cart", pathname) ? " is-on" : ""}`}>
          <TabCart />
          {count > 0 ? <span className="sf-cart-badge">{count > 99 ? "99+" : count}</span> : null}
          Cart
        </Link>
        <Link href={href("/account/login?next=/account")} className={isStoreTabActive("/account", pathname) ? "is-on" : ""}>
          <TabAccount />
          Account
        </Link>
      </nav>
      )}
      <WhatsAppWidget phone={shop.phone} storeName={shop.name} />
    </div>
  );
}

function TabHome() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path className="sf-tab-line" d="M4.2 10.6 12 4l7.8 6.6V20a1 1 0 0 1-1 1h-4.6v-6.2H9.8V21H5.2a1 1 0 0 1-1-1v-9.4Z" />
      <path className="sf-tab-solid" fillRule="evenodd" d="M12 2.6 2.8 10.2a1 1 0 0 0-.3.74V20a2 2 0 0 0 2 2h5.1v-6.6h4.8V22H19.5a2 2 0 0 0 2-2v-9.06a1 1 0 0 0-.36-.76L12 2.6Zm2.2 12.8h-4.4V22h4.4v-6.6Z" />
    </svg>
  );
}

function TabSaved() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path className="sf-tab-line" d="M6.2 3.4h11.6a1 1 0 0 1 1 1V21l-6.8-4L5.2 21V4.4a1 1 0 0 1 1-1Z" />
      <path className="sf-tab-solid" d="M6 2.6h12a1.4 1.4 0 0 1 1.4 1.4V22l-7.4-4.4L4.6 22V4A1.4 1.4 0 0 1 6 2.6Z" />
    </svg>
  );
}

function TabCart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path className="sf-tab-line" d="M6.2 7.6h11.6l-1 12.2H7.2L6.2 7.6Z" />
      <path className="sf-tab-line" d="M9 7.6V6.6a3 3 0 0 1 6 0v1" />
      <path className="sf-tab-solid" fillRule="evenodd" d="M9 6.4a3 3 0 0 1 6 0v1.2h3.2a1 1 0 0 1 1 .9l-1.1 12.2a1 1 0 0 1-1 .9H6.9a1 1 0 0 1-1-.9L4.8 8.5a1 1 0 0 1 1-.9H9V6.4Zm1.6 1.2h2.8V6.4a1.4 1.4 0 0 0-2.8 0v1.2Z" />
    </svg>
  );
}

function TabAccount() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle className="sf-tab-line" cx="12" cy="8" r="3.1" />
      <path className="sf-tab-line" d="M5.2 19.2c1.6-3.3 3.8-4.8 6.8-4.8s5.2 1.5 6.8 4.8" />
      <path className="sf-tab-solid" d="M12 3.6a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4ZM4.6 19.6c1.7-3.8 4.2-5.6 7.4-5.6s5.7 1.8 7.4 5.6A1.2 1.2 0 0 1 18.3 21H5.7a1.2 1.2 0 0 1-1.1-1.4Z" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 11.2 12 4l8 7.2" />
      <path d="M7 10.2V20h10v-9.8" />
    </svg>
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

function FootIcon({ kind }: { kind: "returns" | "privacy" | "terms" | "delivery" | "contact" | "legal" }) {
  const common = {
    viewBox: "0 0 24 24",
    width: 14,
    height: 14,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className: "sf-foot-icon",
  };
  if (kind === "returns") {
    return (
      <svg {...common}>
        <path d="M8 8H5.5V5.5" />
        <path d="M5.8 8A7 7 0 1 1 5 12" />
      </svg>
    );
  }
  if (kind === "privacy") {
    return (
      <svg {...common}>
        <path d="M12 3.5 19 6.2v5.3c0 4.2-2.8 7.2-7 8.9-4.2-1.7-7-4.7-7-8.9V6.2L12 3.5Z" />
      </svg>
    );
  }
  if (kind === "terms") {
    return (
      <svg {...common}>
        <path d="M7 3.5h7l4 4V20H7V3.5Z" />
        <path d="M14 3.5V8h4M9.5 12h5M9.5 15.5h5" />
      </svg>
    );
  }
  if (kind === "delivery") {
    return (
      <svg {...common}>
        <path d="M3 7.5h10v8H3v-8Z" />
        <path d="M13 10.5h4.2L20 13.2V15.5h-7V10.5Z" />
        <path d="M7 18.2a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6ZM17 18.2a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z" />
      </svg>
    );
  }
  if (kind === "contact") {
    return (
      <svg {...common}>
        <path d="M6.5 4.5h11v15h-11v-15Z" />
        <path d="M9 8h6M9 11.5h6M9 15h3.5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 3.5v17" />
      <path d="M12 6.5 6 9.2l6 2.6 6-2.6-6-2.7Z" />
      <path d="M8 19.5h8" />
    </svg>
  );
}

function PayLogo({ id }: { id: PaymentMethodId }) {
  const tone = id === "cash" ? "cash" : id === "transfer" ? "bank" : id === "link" ? "link" : "card";
  return (
    <span className={`sf-pay-logo is-${tone}`} aria-hidden="true">
      {tone === "bank" ? (
        <svg viewBox="0 0 24 24" width="14" height="14">
          <path fill="currentColor" d="M12 4 4 8.5h16L12 4Zm-6 6h2.2v5H6v-5Zm4.9 0h2.2v5h-2.2v-5ZM16 10h2.2v5H16v-5ZM4 17.5h16V20H4v-2.5Z" />
        </svg>
      ) : tone === "cash" ? (
        <svg viewBox="0 0 24 24" width="14" height="14">
          <path fill="currentColor" d="M4 7.5h16v9H4v-9Zm8 7a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM6 10.2h1.4V9H6v1.2Zm10.6 4.8H18V16h-1.4v-1Z" />
        </svg>
      ) : tone === "link" ? (
        <svg viewBox="0 0 24 24" width="14" height="14">
          <path fill="none" stroke="currentColor" strokeWidth="2" d="M10 13a4 4 0 0 0 6 0l2-2a4 4 0 0 0-6-6l-1 1" />
          <path fill="none" stroke="currentColor" strokeWidth="2" d="M14 11a4 4 0 0 0-6 0l-2 2a4 4 0 0 0 6 6l1-1" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="14" height="14">
          <path fill="currentColor" d="M3.5 7.5h17v9h-17v-9Zm0 2.8h17V10h-17v.3Z" />
        </svg>
      )}
    </span>
  );
}
