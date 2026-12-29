"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthEnterScreen } from "@/components/admin/auth-enter";
import { safeEnterNext } from "@/lib/auth/enter";

export default function AuthEnterPage() {
  const [next, setNext] = useState("/dashboard");
  const [played, setPlayed] = useState(false);
  const [ready, setReady] = useState(false);

  const finishStory = useCallback(() => setPlayed(true), []);

  useEffect(() => {
    setNext(safeEnterNext(new URLSearchParams(window.location.search).get("next")));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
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
    if (played && ready) window.location.replace(next);
  }, [next, played, ready]);

  return <AuthEnterScreen onComplete={finishStory} />;
}
