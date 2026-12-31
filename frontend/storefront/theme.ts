import type { CSSProperties } from "react";

export const DEFAULT_PRIMARY = "#E87B45";

type Rgb = { r: number; g: number; b: number };

export function sanitizeHex(input?: string | null) {
  const value = (input || "").trim();
  if (/^#([0-9a-fA-F]{3})$/.test(value)) {
    return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`.toUpperCase();
  }
  if (/^#([0-9a-fA-F]{6})$/.test(value)) return value.toUpperCase();
  return DEFAULT_PRIMARY;
}

function hexToRgb(hex: string): Rgb {
  const value = sanitizeHex(hex).slice(1);
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function toHex({ r, g, b }: Rgb) {
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function channelLuminance(channel: number) {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(rgb: Rgb) {
  return 0.2126 * channelLuminance(rgb.r) + 0.7152 * channelLuminance(rgb.g) + 0.0722 * channelLuminance(rgb.b);
}

function contrastRatio(a: Rgb, b: Rgb) {
  const light = relativeLuminance(a);
  const dark = relativeLuminance(b);
  const [hi, lo] = light > dark ? [light, dark] : [dark, light];
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE = { r: 255, g: 255, b: 255 };
const INK = { r: 17, g: 24, b: 39 };

export function onPrimaryColor(hex: string) {
  const rgb = hexToRgb(hex);
  const white = contrastRatio(rgb, WHITE);
  const dark = contrastRatio(rgb, INK);
  return white >= 4.5 || white >= dark ? "#FFFFFF" : "#111827";
}

function mixTowardWhite(hex: string, amount: number) {
  const rgb = hexToRgb(hex);
  return toHex({
    r: Math.min(255, Math.round(rgb.r + (255 - rgb.r) * amount)),
    g: Math.min(255, Math.round(rgb.g + (255 - rgb.g) * amount)),
    b: Math.min(255, Math.round(rgb.b + (255 - rgb.b) * amount)),
  });
}

function readableOn(bg: string, preferred?: string | null) {
  const base = sanitizeHex(bg);
  const prefer = preferred ? sanitizeHex(preferred) : "";
  if (prefer && contrastRatio(hexToRgb(prefer), hexToRgb(base)) >= 4.5) return prefer;
  return onPrimaryColor(base);
}

function fillFor(hex: string) {
  let fill = sanitizeHex(hex);
  let on = onPrimaryColor(fill);
  for (let step = 0; step < 8 && contrastRatio(hexToRgb(fill), hexToRgb(on)) < 4.5; step += 1) {
    fill = on === "#FFFFFF" ? mixTowardBlack(fill, 0.14) : mixTowardWhite(fill, 0.14);
    on = onPrimaryColor(fill);
  }
  return { fill, on };
}

function mixTowardBlack(hex: string, amount: number) {
  const rgb = hexToRgb(hex);
  const keep = 1 - amount;
  return toHex({
    r: Math.max(0, Math.round(rgb.r * keep)),
    g: Math.max(0, Math.round(rgb.g * keep)),
    b: Math.max(0, Math.round(rgb.b * keep)),
  });
}

export function themeVars(primary?: string | null): CSSProperties {
  const color = sanitizeHex(primary);
  const { fill, on } = fillFor(color);
  const onFill = on;
  const ctaBg = onFill === "#FFFFFF" ? "#FFFFFF" : "#111827";
  const ctaFg = readableOn(ctaBg, fill === ctaBg ? "" : fill);
  const link = readableOn("#FFFFFF", color);
  return {
    "--primary": fill,
    "--primary-hover": mixTowardBlack(fill, 0.12),
    "--primary-active": mixTowardBlack(fill, 0.22),
    "--on-primary": onFill,
    "--cta-bg": ctaBg,
    "--cta-fg": ctaFg === ctaBg ? (ctaBg === "#FFFFFF" ? "#111827" : "#FFFFFF") : ctaFg,
    "--promo-claim-bg": "#F5C842",
    "--promo-claim-fg": "#111827",
    "--link": link === "#FFFFFF" ? "#111827" : link,
    "--bg": "#F5F6F8",
    "--surface": "#FFFFFF",
    "--border": "#E5E7EB",
    "--border-strong": "#D1D5DB",
    "--text": "#111827",
    "--text-secondary": "#4B5563",
    "--text-muted": "#6B7280",
    "--success": "#059669",
    "--danger": "#DC2626",
    "--warning": "#D97706",
    "--whatsapp": "#25D366",
    "--on-whatsapp": "#052E16",
  } as CSSProperties;
}

export function storeInitial(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0].charAt(0)}${words[1].charAt(0)}`.toLocaleUpperCase();
  const letter = words[0]?.charAt(0);
  return letter ? letter.toLocaleUpperCase() : "S";
}
