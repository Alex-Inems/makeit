"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { GoogleSignInButton } from "@/components/admin/google-sign-in";
import { saveShopLook, markLookSet } from "@/components/admin/save-look";
import { DoneStep } from "@/components/onboarding/done-step";
import { LookStep } from "@/components/onboarding/look-step";
import { OnboardBack, OnboardNext, OnboardShell } from "@/components/onboarding/shell";
import { ProductStep } from "@/components/onboarding/product-step";
import { readJson } from "@/lib/http/json";
import { isValidEmail, normalizeEmail } from "@/lib/auth/email";
import {
  PHONE_COUNTRIES,
  phoneCountryByCode,
  validWhatsAppForCountry,
  whatsappDigitsForCountry,
} from "@/lib/onboarding/phone-countries";
import { FIRST_NAME_SUGGESTIONS, shopNameSuggestions, taglineSuggestions } from "@/lib/onboarding/suggestions";
import { SELL_KINDS } from "@/lib/onboarding/palette";
import { storefrontHost, storefrontPath } from "@/lib/shop/url";

const TOTAL = 4;

function handlePreview(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "store";
}

type SignupOk = { error?: string; shop?: { domain?: string; handle?: string }; timing_ms?: number };

function SuggestRow({
  label,
  items,
  onPick,
}: {
  label: string;
  items: string[];
  onPick: (value: string) => void;
}) {
  if (!items.length) return null;
  return (
    <div className="onboard-suggest" aria-label={label}>
      <span className="onboard-suggest-label">{label}</span>
      <div className="onboard-suggest-row">
        {items.map((item) => (
          <button key={item} type="button" className="onboard-suggest-chip" onClick={() => onPick(item)}>
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SignupWizard() {
  const params = useSearchParams();
  const [step, setStep] = useState(1);
  const [error, setError] = useState(params.get("error") || "");
  const [busy, setBusy] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [you, setYou] = useState({ first_name: "", email: "", password: "" });
  const [shop, setShop] = useState({
    name: "",
    phone: "",
    phone_country: "NG",
    industry: "Other",
    sell_mode: "store" as "digital" | "store",
    consent: false,
  });
  const [color, setColor] = useState("#E87B45");
  const [look, setLook] = useState({ tagline: "", logo: null as File | null, hero: null as File | null, logoPreview: "", heroPreview: "" });
  const [website, setWebsite] = useState("");
  const [done, setDone] = useState(false);
  const provisionRef = useRef<Promise<SignupOk> | null>(null);
  const provisionResultRef = useRef<SignupOk | null>(null);
  const checkedEmailRef = useRef("");
  const handle = useMemo(() => handlePreview(shop.name), [shop.name]);
  const phoneCountry = useMemo(() => phoneCountryByCode(shop.phone_country), [shop.phone_country]);
  const shopIdeas = useMemo(
    () => shopNameSuggestions({ firstName: you.first_name, industry: shop.industry, sellMode: shop.sell_mode }),
    [you.first_name, shop.industry, shop.sell_mode],
  );
  const taglineIdeas = useMemo(
    () => taglineSuggestions({ shopName: shop.name, industry: shop.industry, sellMode: shop.sell_mode }),
    [shop.name, shop.industry, shop.sell_mode],
  );

  function validateYou() {
    if (!you.first_name.trim()) return "Type your name.";
    if (!isValidEmail(you.email)) return "Type a full email, like you@email.com.";
    if (you.password.length < 8) return "Password needs 8 or more characters.";
    return "";
  }

  function validateShop() {
    if (!shop.name.trim()) return "Give your shop a name.";
    if (shop.name.trim().length < 2) return "Shop name needs at least 2 characters.";
    if (shop.sell_mode !== "digital" && shop.sell_mode !== "store") return "Pick physical store or digital products.";
    if (shop.sell_mode === "store" && !shop.industry.trim()) return "Pick what you sell.";
    if (!validWhatsAppForCountry(phoneCountry, shop.phone)) {
      return `Type a WhatsApp number for ${phoneCountry.label}, like ${phoneCountry.example}.`;
    }
    if (!shop.consent) return "Tick the box so we can make your shop.";
    return "";
  }

  function validateLook() {
    if (!color.trim()) return "Pick a shop color.";
    if (!look.hero) return "Add a shop photo. This is the big picture at the top — not a product picture.";
    return "";
  }

  async function ensureEmailAvailable(rawEmail = you.email, opts?: { quiet?: boolean }) {
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) return "Type a full email, like you@email.com.";
    if (checkedEmailRef.current === email) return "";
    if (!opts?.quiet) setEmailBusy(true);
    try {
      const res = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await readJson<{ available?: boolean; error?: string }>(res, {
        error: "Could not check email",
      });
      if (!res.ok || json.available === false) {
        return json.error || "That email is already registered. Log in instead.";
      }
      checkedEmailRef.current = email;
      return "";
    } catch {
      return "Could not check email. Try again.";
    } finally {
      if (!opts?.quiet) setEmailBusy(false);
    }
  }

  function tryAdvanceFromYou() {
    if (validateYou()) return;
    if (checkedEmailRef.current !== normalizeEmail(you.email)) return;
    setError("");
    setStep(2);
  }

  function startProvision() {
    if (provisionRef.current) return provisionRef.current;
    const run = (async () => {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: you.first_name.trim(),
          email: normalizeEmail(you.email),
          password: you.password,
          name: shop.name.trim(),
          phone: whatsappDigitsForCountry(phoneCountry, shop.phone),
          industry: shop.industry,
          sell_mode: shop.sell_mode,
          currency: phoneCountry.currency,
          country_code: phoneCountry.code,
          policies_consent: true,
          brand_color: color,
          tagline: look.tagline.trim(),
        }),
      });
      const json = await readJson<SignupOk>(res, { error: "Could not create shop" });
      if (!res.ok) {
        const err = new Error(json.error || "Could not create shop");
        provisionRef.current = null;
        throw err;
      }
      provisionResultRef.current = json;
      return json;
    })();
    provisionRef.current = run;
    return run;
  }

  async function nextFromYou() {
    const message = validateYou();
    if (message) {
      setError(message);
      return;
    }
    const email = normalizeEmail(you.email);
    if (checkedEmailRef.current === email) {
      setError("");
      setStep(2);
      return;
    }
    // One tap: check email, then advance — never bounce back requiring a second tap.
    const emailError = await ensureEmailAvailable(email);
    if (emailError) {
      setError(emailError);
      return;
    }
    setError("");
    setStep(2);
  }

  async function nextFromShop() {
    const youError = validateYou();
    if (youError) {
      setError(youError);
      setStep(1);
      return;
    }
    const emailError = await ensureEmailAvailable(you.email, { quiet: true });
    if (emailError) {
      setError(emailError);
      setStep(1);
      return;
    }
    const message = validateShop();
    if (message) {
      setError(message);
      return;
    }
    setError("");
    void startProvision().catch(() => undefined);
    setStep(3);
  }

  async function finishLook() {
    const youError = validateYou();
    if (youError) {
      setError(youError);
      setStep(1);
      return;
    }
    const shopError = validateShop();
    if (shopError) {
      setError(shopError);
      setStep(2);
      return;
    }
    const lookError = validateLook();
    if (lookError) {
      setError(lookError);
      return;
    }

    setBusy(true);
    setError("");
    try {
      const json = provisionResultRef.current || (await startProvision());
      setWebsite(storefrontPath(json.shop?.handle || handle));

      async function merchantSessionReady() {
        const me = await fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" });
        if (me.ok) return true;
        const login = await fetch("/api/auth/login", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "password",
            email: normalizeEmail(you.email),
            password: you.password,
          }),
        });
        return login.ok;
      }

      let signedIn = await merchantSessionReady();
      let shopReady = false;
      for (let attempt = 0; attempt < 6; attempt++) {
        if (!signedIn) signedIn = await merchantSessionReady();
        const probe = await fetch("/api/shop/onboarding", { credentials: "same-origin", cache: "no-store" });
        if (probe.ok) {
          shopReady = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 120 + attempt * 80));
      }
      if (!signedIn) {
        setBusy(false);
        setError("Signed up, but you’re not signed in yet. Log in with your email and password.");
        return;
      }
      if (!shopReady) {
        setBusy(false);
        setError("Your shop is still opening. Wait a moment, then tap Looks good again.");
        return;
      }

      setBusy(false);
      setStep(4);
      void (async () => {
        try {
          await Promise.all([
            saveShopLook({ tagline: look.tagline, logo: look.logo, hero: look.hero }),
            fetch("/api/shop/onboarding", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ brand_color: color, look_set: true, color_set: true }),
            }),
          ]);
          await markLookSet();
        } catch (err) {
          console.error("[onboard] look upload", err);
        }
      })();
    } catch (err) {
      setBusy(false);
      const message = err instanceof Error ? err.message : "Could not create shop";
      setError(message);
      if (message.toLowerCase().includes("email")) {
        provisionRef.current = null;
        provisionResultRef.current = null;
        checkedEmailRef.current = "";
        setStep(1);
      }
    }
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
    void finishLook();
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
        hint="Continue with Google, or use your name, email, and a password."
        error={error}
        onSubmit={() => void nextFromYou()}
        actions={
          <>
            <OnboardNext busy={emailBusy}>Continue</OnboardNext>
            <p className="onboard-login">
              Already have a shop?{" "}
              <Link href="/admin/login">Log in</Link>
            </p>
          </>
        }
      >
        <div className="onboard-fields">
          <GoogleSignInButton from="signup" />
          <p className="onboard-login">or create with email</p>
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
          <SuggestRow
            label="Ideas"
            items={[...FIRST_NAME_SUGGESTIONS]}
            onPick={(value) => setYou((current) => ({ ...current, first_name: value }))}
          />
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
              onChange={(event) => {
                checkedEmailRef.current = "";
                setYou((current) => ({ ...current, email: event.target.value }));
                if (error) setError("");
              }}
              onBlur={(event) => {
                const trimmed = event.target.value.trim();
                void (async () => {
                  if (!trimmed) return;
                  if (!isValidEmail(trimmed)) {
                    setError("Type a full email, like you@email.com.");
                    return;
                  }
                  setYou((current) => ({ ...current, email: trimmed }));
                  // Quiet check — do not disable Continue (that forced a second tap).
                  const emailError = await ensureEmailAvailable(trimmed, { quiet: true });
                  if (emailError) {
                    setError(emailError);
                    return;
                  }
                  setError((current) => (current.toLowerCase().includes("email") ? "" : current));
                  tryAdvanceFromYou();
                })();
              }}
              autoComplete="email"
              placeholder="you@email.com"
              required
            />
          </label>
          <label className="onboard-label">
            Password
            <input
              className="onboard-input"
              type="password"
              value={you.password}
              onChange={(event) => setYou((current) => ({ ...current, password: event.target.value }))}
              onBlur={() => tryAdvanceFromYou()}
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
        onSubmit={() => void nextFromShop()}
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
          <SuggestRow
            label="Try"
            items={shopIdeas}
            onPick={(value) => setShop((current) => ({ ...current, name: value }))}
          />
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
            <div className="onboard-phone-row">
              <select
                className="onboard-country"
                value={shop.phone_country}
                aria-label="Country code"
                onChange={(event) => setShop((current) => ({ ...current, phone_country: event.target.value }))}
              >
                {PHONE_COUNTRIES.map((row) => (
                  <option key={row.code} value={row.code}>
                    {row.flag} +{row.dial} {row.label}
                  </option>
                ))}
              </select>
              <input
                className="onboard-input onboard-phone-input"
                type="tel"
                inputMode="tel"
                value={shop.phone}
                onChange={(event) => setShop((current) => ({ ...current, phone: event.target.value }))}
                placeholder={phoneCountry.example}
                autoComplete="tel-national"
              />
            </div>
          </label>
          <p className="onboard-note">A green chat button on your shop will open this number.</p>
          <label className="onboard-check">
            <input
              type="checkbox"
              checked={shop.consent}
              onChange={(event) => setShop((current) => ({ ...current, consent: event.target.checked }))}
            />
            <span>I understand Yangaa only hosts my shop. I am the seller.</span>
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
            <OnboardBack
              onClick={() => {
                if (!busy) setStep(2);
              }}
            />
          </>
        }
      >
        <LookStep
          color={color}
          storeName={shop.name}
          tagline={look.tagline}
          taglineIdeas={taglineIdeas}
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
        onDone={() => {
          window.location.assign("/admin");
        }}
      />
    </OnboardShell>
  );
}
