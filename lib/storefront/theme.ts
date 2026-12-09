import type { CSSProperties } from "react";

export const DEFAULT_PRIMARY = "#0F766E";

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

export function onPrimaryColor(hex: string) {
  const rgb = hexToRgb(hex);
  const white = contrastRatio(rgb, { r: 255, g: 255, b: 255 });
  const dark = contrastRatio(rgb, { r: 17, g: 24, b: 39 });
  return white >= 4.5 || white >= dark ? "#FFFFFF" : "#111827";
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
  return {
    "--primary": color,
    "--primary-hover": mixTowardBlack(color, 0.12),
    "--primary-active": mixTowardBlack(color, 0.22),
    "--on-primary": onPrimaryColor(color),
    "--bg": "#FFFFFF",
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
  } as CSSProperties;
}

export function storeInitial(name: string) {
  const letter = name.trim().charAt(0);
  return letter ? letter.toLocaleUpperCase() : "S";
}
