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
  const [scrolled, setScrolled] = useState(false);
  const [products, setProducts] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("land-locked", open);
    return () => document.documentElement.classList.remove("land-locked");
  }, [open]);

  const close = () => {
    setOpen(false);
    setProducts(false);
  };

  return (
    <header className={`land-header${scrolled || products ? " is-scrolled" : ""}${open ? " is-open" : ""}${products ? " is-drop" : ""}`}>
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
          <Link href="/admin/login" className="land-nav-login">
            Log in
          </Link>
          <Link href="/admin/signup" className="land-nav-cta">
            Get started free
          </Link>
        </div>
        <button
          type="button"
          className="land-menu"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
        </button>
      </nav>
      <div className="land-menu-sheet" hidden={!open}>
        <Link href="/admin/signup" className="land-nav-cta" onClick={close}>
          Get started free
        </Link>
        <Link href="/admin/login" className="land-menu-login" onClick={close}>
          Log in
        </Link>
        <button type="button" className="land-menu-products" aria-expanded={products} onClick={() => setProducts((value) => !value)}>
          Products
        </button>
        {products
          ? PRODUCTS.map((item) => (
              <a key={item.title} href={item.href} onClick={close}>
                {item.title}
              </a>
            ))
          : null}
        <a href="#features" onClick={close}>
          Features
        </a>
        <a href="#pricing" onClick={close}>
          Pricing
        </a>
        <a href="#faq" onClick={close}>
          Resources
        </a>
      </div>
    </header>
  );
}
