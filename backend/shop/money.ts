export function formatMoney(kobo: number, currency = "NGN") {
  const amount = Number.isFinite(kobo) ? kobo / 100 : 0;
  const code = (currency || "NGN").toUpperCase();
  if (code === "NGN") {
    const formatted = new Intl.NumberFormat("en-NG", {
      minimumFractionDigits: 0,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
    return `₦${formatted}`;
  }
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: code,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Parse a naira amount typed with optional thousands commas, like 30,000 or 30,000.50. */
export function parseNaira(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : Number.NaN;
  const raw = String(value ?? "")
    .trim()
    .replace(/₦/g, "")
    .replace(/,/g, "")
    .replace(/\s/g, "");
  if (!raw) return 0;
  if (!/^\d+(\.\d+)?$/.test(raw)) return Number.NaN;
  return Number(raw);
}

export function formatNairaInput(value: unknown) {
  const amount = parseNaira(value);
  if (!Number.isFinite(amount)) return String(value ?? "");
  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function nairaToKobo(naira: number) {
  return Math.round(naira * 100);
}

export function koboToNaira(kobo: number) {
  return kobo / 100;
}

export function discountPercent(price: number, compareAt: number | null | undefined) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round((1 - price / compareAt) * 100);
}
