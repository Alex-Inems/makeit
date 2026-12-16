"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { saveShopLook, markLookSet } from "@/components/admin/save-look";
import { DoneStep } from "@/components/onboarding/done-step";
import { LookStep } from "@/components/onboarding/look-step";
import { OnboardBack, OnboardNext, OnboardShell } from "@/components/onboarding/shell";
import { ProductStep } from "@/components/onboarding/product-step";
import { readJson } from "@/lib/http/json";
import { isValidEmail, normalizeEmail } from "@/lib/auth/account";
import { SELL_KINDS } from "@/lib/onboarding/palette";
import { validPhone } from "@/lib/storefront/model";
import { storefrontHost, storefrontPath } from "@/lib/shop/url";

const TOTAL = 4;

function handlePreview(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "store";
}

export function SignupWizard() {
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [you, setYou] = useState({ first_name: "", email: "", password: "" });
  const [shop, setShop] = useState({
    name: "",
    phone: "",
    industry: "Other",
    sell_mode: "store" as "digital" | "store",
    consent: false,
  });
  const [color, setColor] = useState("#E87B45");
  const [look, setLook] = useState({ tagline: "", logo: null as File | null, hero: null as File | null, logoPreview: "", heroPreview: "" });
  const [website, setWebsite] = useState("");
  const [done, setDone] = useState(false);
  const handle = useMemo(() => handlePreview(shop.name), [shop.name]);

  function nextFromYou() {
    setError("");
    if (!you.first_name.trim()) {
      setError("Type your name.");
      return;
    }
    if (!isValidEmail(you.email)) {
      setError("Type a full email, like you@email.com.");
      return;
    }
    if (you.password.length < 8) {
      setError("Password needs 8 or more characters.");
      return;
    }
    setStep(2);
  }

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
    setStep(3);
  }

  async function createStore() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: you.first_name.trim(),
        email: normalizeEmail(you.email),
        password: you.password,
        name: shop.name.trim(),
        phone: shop.phone.trim(),
        industry: shop.industry,
        sell_mode: shop.sell_mode,
        currency: "NGN",
        country_code: "NG",
        policies_consent: true,
        brand_color: color,
      }),
    });
    const json = await readJson<{ error?: string; shop?: { domain?: string; handle?: string } }>(res, { error: "Could not create shop" });
    if (!res.ok) {
      setBusy(false);
      setError(json.error || "Could not create shop");
      if (json.error?.toLowerCase().includes("email")) setStep(1);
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
    setWebsite(storefrontPath(json.shop?.handle || handle));
    setStep(4);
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

  if (done) {
    return <DoneStep storeName={shop.name} website={website || "/store"} />;
  }

  if (step === 1) {
    return (
      <OnboardShell
        step={1}
        total={TOTAL}
        title="Hi. Let’s make your shop."
        hint="Just your name, email, and a password."
        error={error}
        onSubmit={nextFromYou}
        actions={
          <>
            <OnboardNext>Continue</OnboardNext>
            <p className="onboard-login">
              Already have a shop?{" "}
              <Link href="/admin/login">Log in</Link>
            </p>
          </>
        }
      >
        <div className="onboard-fields">
          <label className="onboard-label">
            Your name
            <input
              className="onboard-input"
              value={you.first_name}
              onChange={(event) => setYou((current) => ({ ...current, first_name: event.target.value }))}
              autoComplete="given-name"
              placeholder="Ada"
              autoFocus
            />
          </label>
          <label className="onboard-label">
            Email
            <input
              className="onboard-input"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={you.email}
              onChange={(event) => setYou((current) => ({ ...current, email: event.target.value }))}
              autoComplete="email"
              placeholder="you@email.com"
            />
          </label>
          <label className="onboard-label">
            Password
            <input
              className="onboard-input"
              type="password"
              value={you.password}
              onChange={(event) => setYou((current) => ({ ...current, password: event.target.value }))}
              autoComplete="new-password"
              placeholder="8 or more characters"
            />
          </label>
        </div>
      </OnboardShell>
    );
  }

  if (step === 2) {
    return (
      <OnboardShell
        step={2}
        total={TOTAL}
        title="What’s your shop called?"
        hint="Pick a name people can say out loud."
        error={error}
        onSubmit={nextFromShop}
        actions={
          <>
            <OnboardNext>Continue</OnboardNext>
            <OnboardBack onClick={() => setStep(1)} />
          </>
        }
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
          <p className="onboard-label">What kind of shop?</p>
          <div className="onboard-mode" role="group" aria-label="Shop type">
            <button
              type="button"
              className={`onboard-mode-btn${shop.sell_mode === "store" ? " is-on" : ""}`}
              onClick={() => setShop((current) => ({ ...current, sell_mode: "store" }))}
            >
              Physical store
            </button>
            <button
              type="button"
              className={`onboard-mode-btn${shop.sell_mode === "digital" ? " is-on" : ""}`}
              onClick={() => setShop((current) => ({ ...current, sell_mode: "digital", industry: "Other" }))}
            >
              Digital products
            </button>
          </div>
          {shop.sell_mode === "store" ? (
            <>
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
            </>
          ) : null}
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
          <p className="onboard-note">A green chat button on your shop will open this number.</p>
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

  if (step === 3) {
    return (
      <OnboardShell
        step={3}
        total={TOTAL}
        title="How should your shop look?"
        hint="Color, a shop photo for the top of the page, and a logo if you have one."
        error={error}
        onSubmit={nextFromLook}
        actions={
          <>
            <OnboardNext busy={busy}>Looks good</OnboardNext>
            <OnboardBack onClick={() => setStep(2)} />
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
    <OnboardShell
      step={4}
      total={TOTAL}
      title={shop.sell_mode === "digital" ? "Add your first download" : "Add one thing to sell"}
      hint={
        shop.sell_mode === "digital"
          ? "Name, price, a cover photo, and the file buyers get after payment."
          : "A name, a price, and photos. You can pick several pictures at once."
      }
      actions={null}
    >
      <ProductStep
        mode={shop.sell_mode}
        busy={busy}
        error={error}
        onBusy={setBusy}
        onError={setError}
        onDone={() => setDone(true)}
      />
    </OnboardShell>
  );
}
