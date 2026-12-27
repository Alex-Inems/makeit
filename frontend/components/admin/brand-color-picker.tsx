"use client";

import { SHOP_COLORS } from "@/lib/onboarding/palette";

function hexColor(value: string) {
  return /^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#E87B45";
}

export function BrandColorPicker({
  value,
  onChange,
  name,
}: {
  value: string;
  onChange: (hex: string) => void;
  name?: string;
}) {
  const color = hexColor(value);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="listbox" aria-label="Brand color">
        {SHOP_COLORS.map((item) => {
          const selected = item.hex.toUpperCase() === color.toUpperCase();
          return (
            <button
              key={item.hex}
              type="button"
              role="option"
              aria-selected={selected}
              title={item.name}
              className={`h-10 w-10 rounded-full border-2 ${selected ? "border-[#1d2433] ring-2 ring-[#ff751f]" : "border-white shadow-sm"}`}
              style={{ background: item.hex }}
              onClick={() => onChange(item.hex)}
            >
              <span className="sr-only">{item.name}</span>
            </button>
          );
        })}
        <label className="relative h-10 w-10 overflow-hidden rounded-full border border-[#ece7f2] bg-white" title="Custom color">
          <span className="sr-only">Custom color</span>
          <input
            type="color"
            value={color}
            onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <span
            className="pointer-events-none absolute inset-1 rounded-full"
            style={{ background: `conic-gradient(#e11d48, #e87b45, #eab308, #16a34a, #2563eb, #7c3aed, #e11d48)` }}
          />
        </label>
      </div>
      <p className="mt-2 text-[13px] text-[#667085]">{SHOP_COLORS.find((item) => item.hex.toUpperCase() === color.toUpperCase())?.name || "Custom color"}</p>
      {name ? <input type="hidden" name={name} value={color} /> : null}
    </div>
  );
}
