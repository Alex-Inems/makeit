"use client";

import { useEffect, useState } from "react";
import { ColorStep } from "@/components/onboarding/color-step";
import { DoneStep } from "@/components/onboarding/done-step";
import { OnboardNext, OnboardShell } from "@/components/onboarding/shell";
import { ProductStep } from "@/components/onboarding/product-step";
import { readJson } from "@/lib/http/json";
import { parseOnboarding } from "@/lib/shop/onboarding";

export function SetupWizard() {
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("My shop");
  const [website, setWebsite] = useState("/store");
  const [color, setColor] = useState("#0F766E");
  const [needColor, setNeedColor] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    void fetch("/api/shop/onboarding")
      .then((res) => readJson(res, {} as Record<string, unknown>))
      .then((json) => {
        const shop = json.shop as { name?: string; brand_color?: string; website?: string } | undefined;
        const state = parseOnboarding(json.onboarding);
        if (!state.started || state.complete) {
          window.location.assign("/admin");
          return;
        }
        setName(shop?.name || "My shop");
        setWebsite(shop?.website || "/store");
        setColor(shop?.brand_color || "#0F766E");
        setNeedColor(!state.color_set);
        setReady(true);
      })
      .catch(() => window.location.assign("/admin"));
  }, []);

  async function saveColor() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/shop/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brand_color: color, color_set: true }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Could not save that color.");
      return;
    }
    setNeedColor(false);
  }

  if (done) return <DoneStep storeName={name} website={website} />;
  if (!ready) {
    return (
      <main className="onboard">
        <p className="onboard-hint" style={{ textAlign: "center" }}>
          Getting your shop ready…
        </p>
      </main>
    );
  }

  if (needColor) {
    return (
      <OnboardShell
        step={1}
        total={2}
        title="Pick your shop color"
        hint="Tap a color. The little phone shows how your shop will look."
        error={error}
        onSubmit={() => void saveColor()}
        actions={<OnboardNext busy={busy}>Looks good</OnboardNext>}
      >
        <ColorStep color={color} storeName={name} onChange={setColor} />
      </OnboardShell>
    );
  }

  return (
    <OnboardShell step={2} total={2} title="Add one thing to sell" hint="A name, a price, and a photo. Every item in the shop needs a picture." actions={null}>
      <ProductStep busy={busy} error={error} onBusy={setBusy} onError={setError} onDone={() => setDone(true)} />
    </OnboardShell>
  );
}
