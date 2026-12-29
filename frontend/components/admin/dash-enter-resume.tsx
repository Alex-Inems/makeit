"use client";

import { useEffect } from "react";
import { clearEnterReady, recentlyEntered } from "@/lib/admin/dash-boot";
import { authEnterPath } from "@/lib/auth/enter";

function isMobileDashboard() {
  const standalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
  return Boolean(standalone || window.matchMedia("(max-width: 768px)").matches);
}

function reopenEnter() {
  const next = `${window.location.pathname}${window.location.search}`;
  clearEnterReady();
  window.location.replace(authEnterPath(next));
}

export function DashEnterResume() {
  useEffect(() => {
    if (!isMobileDashboard()) return;
    if (window.location.pathname.startsWith("/dashboard/enter")) return;

    if (!recentlyEntered()) {
      reopenEnter();
      return;
    }

    let hiddenAt = 0;
    const onVisible = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (document.visibilityState === "visible" && hiddenAt && Date.now() - hiddenAt > 700) {
        reopenEnter();
      }
    };
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) reopenEnter();
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  return null;
}
