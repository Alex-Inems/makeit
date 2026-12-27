"use client";

import { useEffect } from "react";

const REGISTER = "/dashboard/signup";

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
      if (res.status === 401 && isMerchantApi(requestUrl(input))) {
        window.location.replace(REGISTER);
      }
      return res;
    };
    void original("/api/shop/bootstrap").then((res) => {
      if (res.status === 401) window.location.replace(REGISTER);
    });
    return () => {
      window.fetch = original;
    };
  }, []);

  return children;
}
