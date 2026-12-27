export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  disabled,
  tone = "default",
}: {
  value: number;
  min?: number;
  max?: number | null;
  onChange: (next: number) => void;
  disabled?: boolean;
  tone?: "default" | "shop";
}) {
  const ceiling = max == null ? Number.POSITIVE_INFINITY : max;
  const nextDown = Math.max(min, value - 1);
  const nextUp = Math.min(ceiling, value + 1);

  return (
    <div className={`sf-qty${tone === "shop" ? " is-shop" : ""}`}>
      <button type="button" aria-label="Decrease quantity" disabled={disabled || value <= min} onClick={() => onChange(nextDown)}>
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max ?? undefined}
        value={value}
        aria-label="Quantity"
        disabled={disabled}
        onChange={(event) => {
          const parsed = Number(event.target.value);
          if (!Number.isFinite(parsed)) return;
          const clamped = Math.min(ceiling, Math.max(min, Math.round(parsed)));
          onChange(clamped);
        }}
      />
      <button type="button" aria-label="Increase quantity" disabled={disabled || value >= ceiling} onClick={() => onChange(nextUp)}>
        +
      </button>
    </div>
  );
}
