export const YANGAA_FEE_RATE = 0.04;

export function yangaaFee(amountKobo: number) {
  const amount = Number.isFinite(amountKobo) ? Math.max(0, amountKobo) : 0;
  return Math.round(amount * YANGAA_FEE_RATE);
}

export function unitProfit(sellingKobo: number, costKobo: number) {
  const selling = Number.isFinite(sellingKobo) ? sellingKobo : 0;
  const cost = Number.isFinite(costKobo) ? Math.max(0, costKobo) : 0;
  const fee = yangaaFee(selling);
  return { selling, cost, fee, profit: selling - cost - fee };
}

export type ProfitLine = {
  quantity?: number | null;
  price?: number | null;
  product_id?: string | null;
  variant_id?: string | null;
};

export type CostLookup = {
  byVariant: Map<string, number>;
  byProduct: Map<string, number>;
};

export function lineCost(line: ProfitLine, lookup: CostLookup) {
  const qty = Math.max(0, Number(line.quantity || 0));
  const variantCost = line.variant_id ? lookup.byVariant.get(line.variant_id) : undefined;
  const productCost = line.product_id ? lookup.byProduct.get(line.product_id) : undefined;
  const unit = variantCost ?? productCost ?? 0;
  return unit * qty;
}

export function orderProfit(revenueKobo: number, lines: ProfitLine[], lookup: CostLookup) {
  const revenue = Number.isFinite(revenueKobo) ? revenueKobo : 0;
  const cost = lines.reduce((sum, line) => sum + lineCost(line, lookup), 0);
  const fee = yangaaFee(revenue);
  return { revenue, cost, fee, profit: revenue - cost - fee };
}
