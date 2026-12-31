"use client";

import { useEffect } from "react";

import { WAITLIST_LAUNCH, WAITLIST_PATH } from "@/lib/platform/waitlist-launch";

const LOGIN = "/dashboard/login";

function requestUrl(input: RequestInfo | URL) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function isMerchantApi(url: string) {
  return (
    url.includes("/api/shop/") ||
    url.includes("/api/auth/account") ||
    url.includes("/api/auth/me") ||
    url.includes("/api/auth/password")
  );
}

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const res = await original(input, init);
      if (
        (res.status === 401 || res.status === 403) &&
        isMerchantApi(requestUrl(input)) &&
        !window.location.pathname.startsWith("/dashboard/login") &&
        !window.location.pathname.startsWith("/dashboard/signup") &&
        !window.location.pathname.startsWith("/waitlist")
      ) {
        window.location.replace(res.status === 403 || WAITLIST_LAUNCH ? WAITLIST_PATH : LOGIN);
      }
      return res;
    };
    return () => {
      window.fetch = original;
    };
  }, []);

  return children;
}
