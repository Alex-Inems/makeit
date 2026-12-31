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

    if (!recentlyEntered()) reopenEnter();
  }, []);

  return null;
}
