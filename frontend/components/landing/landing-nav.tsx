"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MakeitMark } from "@/components/admin/icons";

const PRODUCTS = [
  { href: "#features", title: "Physical store", text: "Sell goods from a shareable shop link" },
  { href: "#features", title: "Digital store", text: "Offer downloads from a second storefront" },
  { href: "#whatsapp", title: "WhatsApp", text: "Keep customer chat one tap away" },
  { href: "#how-it-works", title: "Dashboard", text: "Track orders, stock, and payouts in one place" },
];

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("land-locked", open);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setProducts(false);
      }
    };
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
      setProducts(false);
    };
    onScroll();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.documentElement.classList.remove("land-locked");
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setProducts(false);
  };

  return (
    <header className={`land-header${scrolled ? " is-solid" : ""}${open ? " is-open" : ""}${products ? " is-drop" : ""}`}>
      <nav className="land-nav-bar" aria-label="Primary">
        <Link href="/" className="land-brand" onClick={close}>
          <MakeitMark fill="#1E40AF" />
          <span>Yangaa</span>
        </Link>
        <div className="land-nav-links">
          <div
            className={`land-nav-drop${products ? " is-open" : ""}`}
            onMouseEnter={() => setProducts(true)}
            onMouseLeave={() => setProducts(false)}
          >
            <button type="button" aria-expanded={products} onClick={() => setProducts((value) => !value)}>
              Products
              <span className="land-nav-caret" aria-hidden="true" />
            </button>
            <div className="land-nav-panel">
              {PRODUCTS.map((item) => (
                <a key={item.title} href={item.href} onClick={close}>
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </a>
              ))}
            </div>
          </div>
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">Resources</a>
        </div>
        <div className="land-nav-actions">
          <Link href="/dashboard/login" className="land-nav-login">
            Log in
          </Link>
          <Link href="/dashboard/signup" className="land-nav-cta">
            Get started free
          </Link>
        </div>
        <button
          type="button"
          className="land-menu"
          aria-expanded={open}
          aria-controls="land-side-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
        </button>
      </nav>
      <button type="button" className="land-menu-backdrop" hidden={!open} aria-label="Close menu" onClick={close} />
      <aside id="land-side-nav" className="land-menu-sheet" hidden={!open} aria-label="Site">
        <p className="land-menu-kicker">Menu</p>
        <nav className="land-menu-list">
          {PRODUCTS.map((item) => (
            <a key={item.title} href={item.href} onClick={close}>
              <strong>{item.title}</strong>
              <span>{item.text}</span>
            </a>
          ))}
          <a href="#features" onClick={close}>
            Features
          </a>
          <a href="#pricing" onClick={close}>
            Pricing
          </a>
          <a href="#faq" onClick={close}>
            Resources
          </a>
        </nav>
        <div className="land-menu-foot">
          <Link href="/dashboard/signup" className="land-nav-cta" onClick={close}>
            Get started free
          </Link>
          <Link href="/dashboard/login" className="land-menu-login" onClick={close}>
            Log in
          </Link>
        </div>
      </aside>
    </header>
  );
}
