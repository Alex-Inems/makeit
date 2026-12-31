/** Bachs charges ₦50 for a naira payout to a Nigerian bank, taken from the amount it sends. */
export const BANK_PAYOUT_FEE_KOBO = 5_000;

export type SaleBreakdown = {
  price: number;
  customerPaid: number | null;
  processing: number;
  yangaa: number;
  share: number;
  bankFee: number;
  bank: number;
  paidOut: boolean;
  recorded: boolean;
};

export function saleBreakdown(input: {
  priceKobo: number;
  ledgerFee?: number | null;
  ledgerNet?: number | null;
  payoutStatus?: string | null;
  customerPaidKobo?: number | null;
}): SaleBreakdown {
  const price = Math.max(0, Math.round(Number(input.priceKobo) || 0));
  const recorded = input.ledgerNet != null;
  const yangaa = recorded ? Math.max(0, Math.round(Number(input.ledgerFee) || 0)) : 0;
  const share = recorded ? Math.max(0, Math.round(Number(input.ledgerNet) || 0)) : 0;
  const paidOut = input.payoutStatus === "paid" && share > 0;
  const bankFee = paidOut ? Math.min(BANK_PAYOUT_FEE_KOBO, share) : 0;
  const customerRaw = Math.round(Number(input.customerPaidKobo) || 0);
  const customerPaid = customerRaw > price ? customerRaw : null;
  return {
    price,
    customerPaid,
    processing: customerPaid ? customerPaid - price : 0,
    yangaa,
    share,
    bankFee,
    bank: paidOut ? share - bankFee : 0,
    paidOut,
    recorded,
  };
}
