"use client";

import { useRef } from "react";
import { ColorStep } from "@/components/onboarding/color-step";

export function LookStep({
  color,
  storeName,
  tagline,
  taglineIdeas = [],
  logoPreview,
  heroPreview,
  onColor,
  onTagline,
  onLogo,
  onHero,
}: {
  color: string;
  storeName: string;
  tagline: string;
  taglineIdeas?: string[];
  logoPreview: string;
  heroPreview: string;
  onColor: (hex: string) => void;
  onTagline: (value: string) => void;
  onLogo: (file: File | null) => void;
  onHero: (file: File | null) => void;
}) {
  const heroInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);

  return (
    <div className="onboard-fields">
      <ColorStep color={color} storeName={storeName} tagline={tagline} heroPreview={heroPreview} onChange={onColor} />
      <label className="onboard-label">
        Short line under your name
        <input
          className="onboard-input"
          value={tagline}
          onChange={(event) => onTagline(event.target.value)}
          placeholder="Fresh meals. Ready today."
        />
      </label>
      {taglineIdeas.length ? (
        <div className="onboard-suggest" aria-label="Tagline ideas">
          <span className="onboard-suggest-label">Try</span>
          <div className="onboard-suggest-row">
            {taglineIdeas.map((item) => (
              <button key={item} type="button" className="onboard-suggest-chip" onClick={() => onTagline(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <p className="onboard-note">The big photo at the top of your website is a shop photo — not a product picture.</p>
      <button type="button" className="onboard-photo is-banner" onClick={() => heroInput.current?.click()}>
        {heroPreview ? <img src={heroPreview} alt="" /> : <span>Add your shop photo</span>}
      </button>
      <input
        ref={heroInput}
        type="file"
        accept="image/*"
        className="onboard-sr-file"
        onChange={(event) => onHero(event.target.files?.[0] || null)}
      />
      <button type="button" className="onboard-photo is-logo" onClick={() => logoInput.current?.click()}>
        {logoPreview ? <img src={logoPreview} alt="" /> : <span>Logo (optional)</span>}
      </button>
      <input
        ref={logoInput}
        type="file"
        accept="image/*"
        className="onboard-sr-file"
        onChange={(event) => onLogo(event.target.files?.[0] || null)}
      />
    </div>
  );
}
