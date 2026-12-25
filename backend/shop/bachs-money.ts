/** Yangaa stores kobo integers. Bachs wants decimal strings at currency precision. */

export function koboToBachsAmount(kobo: number) {
  const amount = Math.max(0, Math.round(Number(kobo) || 0));
  return (amount / 100).toFixed(2);
}

export function bachsAmountToKobo(amount: string | number | null | undefined) {
  const raw = String(amount ?? "").trim();
  if (!raw) return 0;
  const naira = Number(raw);
  if (!Number.isFinite(naira)) return 0;
  return Math.round(naira * 100);
}

export function marketplaceSplit(grossKobo: number, feePercent: number) {
  const gross = Math.max(0, Math.round(Number(grossKobo) || 0));
  const pct = Number.isFinite(feePercent) ? feePercent : 5;
  let fee = Math.max(0, Math.round((gross * pct) / 100));
  if (gross >= 2 && fee < 1) fee = 1;
  if (fee >= gross) fee = Math.max(0, gross - 1);
  const seller = Math.max(0, gross - fee);
  return {
    grossKobo: gross,
    feeKobo: fee,
    sellerKobo: seller,
    gross: koboToBachsAmount(gross),
    fee: koboToBachsAmount(fee),
    seller: koboToBachsAmount(seller),
    ok: fee > 0 && seller > 0 && fee < gross,
  };
}

export function amountsMatch(expectedKobo: number, bachsAmount: string | null | undefined, currency: string | null | undefined) {
  if (String(currency || "").toUpperCase() !== "NGN") return false;
  return bachsAmountToKobo(bachsAmount) === Math.max(0, Math.round(Number(expectedKobo) || 0));
}
