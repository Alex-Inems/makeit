"use client";

import { useMemo, useState } from "react";
import { markLookSet, saveShopLook } from "@/components/admin/save-look";
import { DoneStep } from "@/components/onboarding/done-step";
import { LookStep } from "@/components/onboarding/look-step";
import { OnboardBack, OnboardNext, OnboardShell } from "@/components/onboarding/shell";
import { ProductStep } from "@/components/onboarding/product-step";
import { readJson } from "@/lib/http/json";
import { SELL_KINDS } from "@/lib/onboarding/palette";
import { validPhone } from "@/lib/storefront/model";
import { storefrontHost, storefrontPath } from "@/lib/shop/url";

function handlePreview(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "store";
}

export function StoreWizard() {
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [shop, setShop] = useState({ name: "", phone: "", industry: "Other", consent: false });
  const [color, setColor] = useState("#E87B45");
  const [look, setLook] = useState({ tagline: "", logo: null as File | null, hero: null as File | null, logoPreview: "", heroPreview: "" });
  const [website, setWebsite] = useState("/store");
  const [done, setDone] = useState(false);
  const handle = useMemo(() => handlePreview(shop.name), [shop.name]);

  function nextFromShop() {
    setError("");
    if (!shop.name.trim()) {
      setError("Give your shop a name.");
      return;
    }
    if (!validPhone(shop.phone)) {
      setError("Type a WhatsApp number, like 0803 000 0000.");
      return;
    }
    if (!shop.consent) {
      setError("Tick the box so we can make your shop.");
      return;
    }
    setStep(2);
  }

  async function createStore() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/shop/shops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: shop.name.trim(),
        phone: shop.phone.trim(),
        industry: shop.industry,
        currency: "NGN",
        country_code: "NG",
        policies_consent: true,
        brand_color: color,
      }),
    });
    const json = await readJson<{ error?: string; shop?: { shop_domain?: string } }>(res, { error: "Could not create shop" });
    if (!res.ok) {
      setBusy(false);
      setError(json.error || "Could not create shop");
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
    setWebsite(storefrontPath(handle));
    setStep(3);
  }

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

  function nextFromLook() {
    setError("");
    if (!look.hero) {
      setError("Add a shop photo. This is the big picture at the top — not a product picture.");
      return;
    }
    void createStore();
  }

  if (done) return <DoneStep storeName={shop.name} website={website} />;

  if (step === 1) {
    return (
      <OnboardShell
        step={1}
        total={3}
        title="What’s this shop called?"
        hint="Each shop is its own business. Keep the name short."
        error={error}
        onSubmit={nextFromShop}
        actions={<OnboardNext>Continue</OnboardNext>}
      >
        <div className="onboard-fields">
          <label className="onboard-label">
            Shop name
            <input
              className="onboard-input"
              value={shop.name}
              onChange={(event) => setShop((current) => ({ ...current, name: event.target.value }))}
              placeholder="Ada’s Kitchen"
              autoFocus
            />
          </label>
          {shop.name.trim() ? <p className="onboard-url">Your link: {storefrontHost(handle)}</p> : null}
          <p className="onboard-label">What do you sell?</p>
          <div className="onboard-chips">
            {SELL_KINDS.map((kind) => (
              <button
                key={kind.id}
                type="button"
                className={`onboard-chip${shop.industry === kind.id ? " is-on" : ""}`}
                onClick={() => setShop((current) => ({ ...current, industry: kind.id }))}
              >
                <span aria-hidden="true">{kind.emoji} </span>
                {kind.label}
              </button>
            ))}
          </div>
          <label className="onboard-label">
            WhatsApp number
            <input
              className="onboard-input"
              type="tel"
              inputMode="tel"
              value={shop.phone}
              onChange={(event) => setShop((current) => ({ ...current, phone: event.target.value }))}
              placeholder="0803 000 0000"
              autoComplete="tel"
            />
          </label>
          <label className="onboard-check">
            <input
              type="checkbox"
              checked={shop.consent}
              onChange={(event) => setShop((current) => ({ ...current, consent: event.target.checked }))}
            />
            <span>I understand MAKEIT only hosts my shop. I am the seller.</span>
          </label>
        </div>
      </OnboardShell>
    );
  }

  if (step === 2) {
    return (
      <OnboardShell
        step={2}
        total={3}
        title="How should your shop look?"
        hint="Color, a shop photo for the top of the page, and a logo if you have one."
        error={error}
        onSubmit={nextFromLook}
        actions={
          <>
            <OnboardNext busy={busy}>Looks good</OnboardNext>
            <OnboardBack onClick={() => setStep(1)} />
          </>
        }
      >
        <LookStep
          color={color}
          storeName={shop.name}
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
    <OnboardShell step={3} total={3} title="Add one thing to sell" hint="A name, a price, and a photo. Every item in the shop needs a picture." actions={null}>
      <ProductStep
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
