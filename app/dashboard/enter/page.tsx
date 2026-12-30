"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthEnterScreen } from "@/components/admin/auth-enter";
import { markEnterReady, preloadDashboard } from "@/lib/admin/dash-boot";
import { isMobileEnterClient, safeEnterNext } from "@/lib/auth/enter";

export default function AuthEnterPage() {
  const [next, setNext] = useState("/dashboard");
  const [played, setPlayed] = useState(false);
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [viewportReady, setViewportReady] = useState(false);

  const finishStory = useCallback(() => setPlayed(true), []);

  useEffect(() => {
    setNext(safeEnterNext(new URLSearchParams(window.location.search).get("next")));
    setMobile(isMobileEnterClient());
    setViewportReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const dest = safeEnterNext(new URLSearchParams(window.location.search).get("next"));
    void fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then((res) => {
        if (cancelled) return null;
        if (!res.ok) {
          void res
            .json()
            .then((json: { waitlist?: boolean }) => {
              window.location.replace(json.waitlist ? "/waitlist" : "/dashboard/login");
            })
            .catch(() => window.location.replace("/dashboard/login"));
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
    if (!ready || !viewportReady) return;
    if (mobile && !played) return;
    markEnterReady();
    window.location.replace(next);
  }, [mobile, next, played, ready, viewportReady]);

  if (!signedIn || !viewportReady || !mobile) return <main className="auth-enter" aria-hidden="true" />;

  return <AuthEnterScreen onComplete={finishStory} />;
}
