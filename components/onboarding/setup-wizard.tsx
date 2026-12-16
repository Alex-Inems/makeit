"use client";

import { useEffect, useState } from "react";
import { markLookSet, saveShopLook } from "@/components/admin/save-look";
import { DoneStep } from "@/components/onboarding/done-step";
import { LookStep } from "@/components/onboarding/look-step";
import { OnboardNext, OnboardShell } from "@/components/onboarding/shell";
import { ProductStep } from "@/components/onboarding/product-step";
import { readJson } from "@/lib/http/json";
import { parseOnboarding, type SellMode } from "@/lib/shop/onboarding";

export function SetupWizard() {
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("My shop");
  const [website, setWebsite] = useState("/store");
  const [color, setColor] = useState("#E87B45");
  const [sellMode, setSellMode] = useState<SellMode>("store");
  const [look, setLook] = useState({ tagline: "", logo: null as File | null, hero: null as File | null, logoPreview: "", heroPreview: "" });
  const [needLook, setNeedLook] = useState(true);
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
        setColor(shop?.brand_color || "#E87B45");
        setSellMode(state.sell_mode);
        setNeedLook(!state.look_set);
        setReady(true);
      })
      .catch(() => window.location.assign("/admin"));
  }, []);

  function pickLook(kind: "logo" | "hero", file: File | null) {
    const key = kind === "logo" ? "logoPreview" : "heroPreview";
    const prev = look[key];
    if (prev) URL.revokeObjectURL(prev);
    setLook((current) => ({
      ...current,
      [kind]: file,
      [key]: file ? URL.createObjectURL(file) : "",
    }));
  }

  async function saveLook() {
    if (!look.hero) {
      setError("Add a shop photo. This is the big picture at the top — not a product picture.");
      return;
    }
    setBusy(true);
    setError("");
    const colorRes = await fetch("/api/shop/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brand_color: color, color_set: true }),
    });
    if (!colorRes.ok) {
      setBusy(false);
      setError("Could not save that color.");
      return;
    }
    try {
      await saveShopLook({ tagline: look.tagline, logo: look.logo, hero: look.hero });
      await markLookSet();
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Could not save your shop look.");
      return;
    }
    setBusy(false);
    setNeedLook(false);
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

  if (needLook) {
    return (
      <OnboardShell
        step={1}
        total={2}
        title="How should your shop look?"
        hint="Color, a shop photo for the top of the page, and a logo if you have one."
        error={error}
        onSubmit={() => void saveLook()}
        actions={<OnboardNext busy={busy}>Looks good</OnboardNext>}
      >
        <LookStep
          color={color}
          storeName={name}
          tagline={look.tagline}
          logoPreview={look.logoPreview}
          heroPreview={look.heroPreview}
          onColor={setColor}
          onTagline={(value) => setLook((current) => ({ ...current, tagline: value }))}
          onLogo={(file) => pickLook("logo", file)}
          onHero={(file) => pickLook("hero", file)}
        />
      </OnboardShell>
    );
  }

  return (
    <OnboardShell
      step={2}
      total={2}
      title={sellMode === "digital" ? "Add your first download" : "Add one thing to sell"}
      hint={
        sellMode === "digital"
          ? "Name, price, a cover photo, and the file buyers get after payment."
          : "A name, a price, and photos. You can pick several pictures at once."
      }
      actions={null}
    >
      <ProductStep
        mode={sellMode}
        busy={busy}
        error={error}
        onBusy={setBusy}
        onError={setError}
        onDone={() => {
          window.location.assign("/admin");
        }}
      />
    </OnboardShell>
  );
}
