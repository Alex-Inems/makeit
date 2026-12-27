"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> };

function isStandalone() {
  if (typeof window === "undefined") return true;
  const mq = window.matchMedia?.("(display-mode: standalone)")?.matches;
  const ios = "standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return Boolean(mq || ios);
}

function isIos() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function useAdminPwa() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (!window.location.pathname.startsWith("/dashboard")) return;
    void navigator.serviceWorker.register("/dashboard/sw.js", { scope: "/dashboard/" }).catch(() => undefined);
  }, []);
}

export function InstallDashboard() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(true);
  const [iosHelp, setIosHelp] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    function onPrompt(incoming: Event) {
      incoming.preventDefault();
      setEvent(incoming as InstallEvent);
      setInstalled(false);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", () => {
      setInstalled(true);
      setEvent(null);
      setIosHelp(false);
    });
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (installed) return null;

  const ios = isIos();

  return (
    <div className="dash-install">
      <button
        type="button"
        className="p-btn p-btn-secondary w-full sm:w-auto"
        disabled={busy}
        onClick={() => {
          if (event) {
            setBusy(true);
            void event
              .prompt()
              .catch(() => undefined)
              .finally(() => {
                setBusy(false);
                setEvent(null);
              });
            return;
          }
          if (ios) {
            setIosHelp((open) => !open);
            return;
          }
          setIosHelp((open) => !open);
        }}
      >
        {busy ? "Opening…" : "Install dashboard"}
      </button>
      {iosHelp ? (
        <div className="dash-install-help" role="status">
          {ios ? (
            <ol>
              <li>
                Tap <strong>Share</strong> <span aria-hidden="true">□↑</span> in Safari
              </li>
              <li>
                Choose <strong>Add to Home Screen</strong>
              </li>
              <li>
                Tap <strong>Add</strong>
              </li>
            </ol>
          ) : event ? null : (
            <p>
              Open this page in <strong>Chrome</strong> on your phone, then use the browser menu →{" "}
              <strong>Install app</strong> / <strong>Add to Home screen</strong>.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
