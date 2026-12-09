"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void> };

export function useAdminPwa() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (!window.location.pathname.startsWith("/admin")) return;
    void navigator.serviceWorker.register("/admin/sw.js", { scope: "/admin/" }).catch(() => undefined);
  }, []);
}

export function InstallDashboard() {
  const [event, setEvent] = useState<InstallEvent | null>(null);

  useEffect(() => {
    function onPrompt(incoming: Event) {
      incoming.preventDefault();
      setEvent(incoming as InstallEvent);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!event) return null;

  return (
    <button
      type="button"
      className="p-btn p-btn-secondary w-full sm:w-auto"
      onClick={() => {
        void event.prompt();
        setEvent(null);
      }}
    >
      Install dashboard
    </button>
  );
}
