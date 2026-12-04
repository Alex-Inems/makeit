"use client";

import { useEffect } from "react";

export function JobTicker() {
  useEffect(() => {
    let alive = true;
    let busy = false;
    const beat = async () => {
      if (!alive || busy) return;
      busy = true;
      try {
        await fetch("/api/jobs/tick", { method: "POST" });
      } catch {
        /* dashboard keeps polling */
      } finally {
        busy = false;
      }
    };
    const id = window.setInterval(() => {
      if (alive) void beat();
    }, 4000);
    void beat();
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);
  return null;
}
