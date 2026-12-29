"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthEnterScreen } from "@/components/admin/auth-enter";
import { markEnterReady, preloadDashboard } from "@/lib/admin/dash-boot";
import { safeEnterNext } from "@/lib/auth/enter";

export default function AuthEnterPage() {
  const [next, setNext] = useState("/dashboard");
  const [played, setPlayed] = useState(false);
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const finishStory = useCallback(() => setPlayed(true), []);

  useEffect(() => {
    setNext(safeEnterNext(new URLSearchParams(window.location.search).get("next")));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const dest = safeEnterNext(new URLSearchParams(window.location.search).get("next"));
    void fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then((res) => {
        if (cancelled) return null;
        if (!res.ok) {
          window.location.replace("/dashboard/login");
          return null;
        }
        setSignedIn(true);
        return preloadDashboard(dest);
      })
      .then((result) => {
        if (cancelled || !result) return;
        if (!result.signedIn) {
          window.location.replace("/dashboard/login");
          return;
        }
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) window.location.replace("/dashboard/login");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!played || !ready) return;
    markEnterReady();
    window.location.replace(next);
  }, [next, played, ready]);

  if (!signedIn) return <main className="auth-enter" aria-hidden="true" />;

  return <AuthEnterScreen onComplete={finishStory} />;
}
