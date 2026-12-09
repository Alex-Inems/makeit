"use client";

import { SHOP_COLORS } from "@/lib/onboarding/palette";
import { onPrimaryColor, themeVars } from "@/lib/storefront/theme";

export function ColorStep({
  color,
  storeName,
  tagline,
  heroPreview,
  onChange,
}: {
  color: string;
  storeName: string;
  tagline?: string;
  heroPreview?: string;
  onChange: (hex: string) => void;
}) {
  const name = storeName.trim() || "My shop";

  return (
    <div>
      <div className="onboard-phone" style={themeVars(color)}>
        <div className="onboard-phone-bar" />
        <div
          className={`onboard-phone-hero${heroPreview ? " has-photo" : ""}`}
          style={heroPreview ? { backgroundImage: `url(${heroPreview})` } : undefined}
        >
          <p className="onboard-phone-name">{name}</p>
          <p className="onboard-phone-tag">{tagline?.trim() || "Open for orders"}</p>
          <span className="onboard-phone-cta">Shop products</span>
        </div>
        <div className="onboard-phone-item">
          <span className="onboard-phone-swatch" />
          <span>Your first item</span>
        </div>
      </div>
      <div className="onboard-swatches" role="listbox" aria-label="Shop color">
        {SHOP_COLORS.map((item) => {
          const selected = item.hex.toUpperCase() === color.toUpperCase();
          return (
            <button
              key={item.hex}
              type="button"
              role="option"
              aria-selected={selected}
              className={`onboard-swatch${selected ? " is-on" : ""}`}
              style={{ background: item.hex, color: onPrimaryColor(item.hex) }}
              onClick={() => onChange(item.hex)}
            >
              <span className="onboard-sr">{item.name}</span>
              {selected ? "✓" : ""}
            </button>
          );
        })}
      </div>
      <p className="onboard-color-name">{SHOP_COLORS.find((item) => item.hex.toUpperCase() === color.toUpperCase())?.name || "Your color"}</p>
    </div>
  );
}
