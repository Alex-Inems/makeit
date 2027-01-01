"use client";

import { useEffect, useState } from "react";
import { storeFetch } from "@/lib/storefront/client";

export function OwnerDashboardLink({ pathname }: { pathname: string }) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    void storeFetch("/api/shop/owner-access", undefined, pathname)
      .then((res) => res.json())
      .then((json) => setUrl(json?.owner && json.dashboard_url ? String(json.dashboard_url) : ""))
      .catch(() => setUrl(""));
  }, [pathname]);

  if (!url) return null;
  return (
    <a href={url} className="sf-btn-secondary sf-account-dash">
      Dashboard
    </a>
  );
}
