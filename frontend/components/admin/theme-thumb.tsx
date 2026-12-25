import { getThemePreset, type ThemePresetId } from "@/lib/themes/presets";

export function ThemeThumb({ preset, className = "" }: { preset: ThemePresetId | string; className?: string }) {
  const look = getThemePreset(preset);
  const colors = look.defaults.colors;
  return (
    <div className={`overflow-hidden border border-line ${className}`} style={{ background: colors.background, color: colors.text }}>
      <div className="h-5" style={{ background: colors.text }} />
      <div className="px-3 py-3">
        <div className="mx-auto h-2 w-16" style={{ background: colors.text, opacity: 0.85 }} />
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {Array.from({ length: look.gridCols === 2 ? 2 : 3 }).map((_, index) => (
            <div key={index} className={look.rounded ? "rounded-md" : ""} style={{ background: colors.surface, aspectRatio: look.cardRatio.replace("/", " / ") }} />
          ))}
        </div>
        <div className="mt-3 h-6 w-20" style={{ background: colors.accent }} />
      </div>
    </div>
  );
}
