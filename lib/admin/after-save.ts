"use client";

/** Smooth return to admin overview after a successful save. */
export function goAdminOverview(delayMs = 120) {
  if (typeof window === "undefined") return;
  const go = () => {
    window.location.assign("/dashboard");
  };
  if (delayMs <= 0) {
    go();
    return;
  }
  window.setTimeout(go, delayMs);
}
