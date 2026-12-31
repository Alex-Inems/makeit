"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { readCookieChoice, writeCookieChoice, type CookieChoice } from "./cookie-choice";

function onStoreHost() {
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "lvh.me") return false;
  if (host === "yangaa.store" || host === "www.yangaa.store") return false;
  return true;
}

export function CookieNotice() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const [storeHost, setStoreHost] = useState(false);
  const duringIntro = pathname.startsWith("/dashboard/enter");

  useEffect(() => {
    setStoreHost(onStoreHost());
    setOpen(!duringIntro && !readCookieChoice());
  }, [duringIntro]);

  function choose(value: CookieChoice) {
    writeCookieChoice(value);
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="cookie-notice" role="dialog" aria-labelledby="cookie-notice-title" aria-describedby="cookie-notice-copy">
      <div className="cookie-notice-card">
        <p id="cookie-notice-title" className="cookie-notice-title">Cookies on Yangaa</p>
        <p id="cookie-notice-copy" className="cookie-notice-copy">
          Yangaa uses essential cookies to keep you signed in, remember a cart, and protect the site. Visit counts are
          optional. You can reject them and still use the site.
        </p>
        {details ? (
          <ul className="cookie-notice-list">
            <li>
              <strong>Essential.</strong> Sign-in, store session, cart, and security. These stay on because the site cannot
              take an order without them.
            </li>
            <li>
              <strong>Optional.</strong> A first-party visit cookie so a store can see which pages were opened. It is off
              until you accept.
            </li>
          </ul>
        ) : null}
        <div className="cookie-notice-actions">
          <button type="button" className="cookie-notice-btn" onClick={() => choose("essential")}>
            Essential only
          </button>
          <button type="button" className="cookie-notice-btn cookie-notice-btn-primary" onClick={() => choose("all")}>
            Accept all
          </button>
        </div>
        <p className="cookie-notice-links">
          <button type="button" onClick={() => setDetails((value) => !value)}>
            {details ? "Hide details" : "Cookie details"}
          </button>
          <a href={storeHost ? "/policies/cookie-policy" : "/cookies"}>Cookie policy</a>
          <a href={storeHost ? "/policies/privacy-policy" : "/privacy"}>Privacy policy</a>
        </p>
      </div>
    </div>
  );
}
