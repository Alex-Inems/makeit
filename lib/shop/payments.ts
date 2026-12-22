import { platformFeePercent } from "@/lib/shop/platform-fee";
import { marketplaceBachsReady } from "@/lib/shop/bachs-ready";

export const PAYMENT_METHOD_IDS = ["card", "opay", "transfer", "cash", "paystack", "bachs", "link"] as const;
export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number];

const ALIAS: Record<string, PaymentMethodId> = {
  transfer: "transfer",
  bank: "transfer",
  palmpay: "transfer",
  moniepoint: "transfer",
  kuda: "transfer",
  cash: "cash",
  cod: "cash",
  pod: "cash",
  card: "card",
  opay: "opay",
  wallet: "opay",
  paystack: "paystack",
  bachs: "bachs",
  link: "link",
  "payment-link": "link",
  payment_link: "link",
};

export const DEFAULT_BANK_NOTE =
  "Send from any bank, OPay, Palmpay, Moniepoint, or Kuda. Use your order number as the transfer reference.";

export type ShopPayments = {
  provider: string;
  test_mode: boolean;
  supported: PaymentMethodId[];
  bank_name: string;
  account_name: string;
  account_number: string;
  bank_note: string;
  settlement_bank_code: string;
  paystack_subaccount_code: string;
  paystack_public_key: string;
  paystack_secret_key: string;
  payment_link: string;
  bachs_account_id: string;
  bachs_payout_destination_status: string;
};

export type PublicPay = {
  bank_name: string;
  account_name: string;
  account_number: string;
  bank_note: string;
  paystack_public_key: string;
  payment_link: string;
  marketplace: boolean;
  paystack_subaccount_code: string;
  platform_fee_percent: number;
  settlement_bank_code: string;
};

export type ConnectHint = {
  accountId?: string | null;
  destinationStatus?: string | null;
};

export const emptyPay: PublicPay = {
  bank_name: "",
  account_name: "",
  account_number: "",
  bank_note: "",
  paystack_public_key: "",
  payment_link: "",
  marketplace: false,
  paystack_subaccount_code: "",
  platform_fee_percent: 5,
  settlement_bank_code: "",
};

export function normalizeMethod(value: string): PaymentMethodId | "" {
  return ALIAS[value.trim().toLowerCase()] || "";
}

export function normalizeMethods(values: unknown): PaymentMethodId[] {
  const list = Array.isArray(values) ? values : [];
  const out: PaymentMethodId[] = [];
  for (const value of list) {
    const id = normalizeMethod(String(value));
    if (id && !out.includes(id)) out.push(id);
  }
  return out.length ? out : ["card", "opay", "transfer", "cash"];
}

export function paymentLabel(value: string) {
  const id = normalizeMethod(value) || value.toLowerCase();
  if (id === "transfer") return "Bank transfer";
  if (id === "cash") return "Pay on delivery";
  if (id === "card" || id === "opay" || id === "paystack" || id === "bachs") return "Pay online";
  if (id === "link") return "Payment link";
  return value;
}

export function paymentHint(id: PaymentMethodId) {
  if (id === "transfer") return "Send to the account shown after you place the order";
  if (id === "cash") return "Pay when the order arrives";
  if (id === "card" || id === "opay" || id === "paystack" || id === "bachs") {
    return "Card, transfer, and wallets — pay on the secure checkout page";
  }
  return "Opens the store’s payment link";
}

export function isOnlineCheckoutMethod(method: PaymentMethodId | string) {
  const id = normalizeMethod(String(method)) || String(method);
  return id === "card" || id === "opay" || id === "paystack" || id === "bachs";
}

export function isPaystackCheckoutMethod(method: PaymentMethodId) {
  return isOnlineCheckoutMethod(method);
}

export function parsePayments(raw: unknown): ShopPayments {
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    provider: String(data.provider || "bachs"),
    test_mode: Boolean(data.test_mode),
    supported: normalizeMethods(data.supported),
    bank_name: String(data.bank_name || "").trim(),
    account_name: String(data.account_name || "").trim(),
    account_number: String(data.account_number || "").trim(),
    bank_note: String(data.bank_note || "").trim() || DEFAULT_BANK_NOTE,
    settlement_bank_code: String(data.settlement_bank_code || "").trim(),
    paystack_subaccount_code: String(data.paystack_subaccount_code || "").trim(),
    paystack_public_key: String(data.paystack_public_key || "").trim(),
    paystack_secret_key: String(data.paystack_secret_key || "").trim(),
    payment_link: String(data.payment_link || data.link || "").trim(),
    bachs_account_id: String(data.bachs_account_id || "").trim(),
    bachs_payout_destination_status: String(data.bachs_payout_destination_status || "").trim(),
  };
}

export function publicPay(pay: ShopPayments, connect?: ConnectHint): PublicPay {
  const accountId = String(connect?.accountId || pay.bachs_account_id || "").trim();
  const destination = String(connect?.destinationStatus || pay.bachs_payout_destination_status || "").trim();
  const marketplace = Boolean(marketplaceBachsReady() && accountId && destination === "approved");
  return {
    bank_name: pay.bank_name,
    account_name: pay.account_name,
    account_number: pay.account_number,
    bank_note: pay.bank_note,
    paystack_public_key: "",
    payment_link: pay.payment_link,
    marketplace,
    paystack_subaccount_code: "",
    platform_fee_percent: platformFeePercent(),
    settlement_bank_code: pay.settlement_bank_code,
  };
}

export function redactPaymentsForClient(raw: unknown) {
  const pay = parsePayments(raw);
  return {
    ...pay,
    paystack_secret_key: "",
    paystack_public_key: "",
    paystack_secret_configured: false,
    marketplace_ready: Boolean(pay.bachs_account_id && pay.bachs_payout_destination_status === "approved"),
    platform_fee_percent: platformFeePercent(),
    bachs_account_configured: Boolean(pay.bachs_account_id),
    bachs_bank_approved: pay.bachs_payout_destination_status === "approved",
  };
}

export function checkoutMethods(supported: PaymentMethodId[], pay: PublicPay) {
  const next = supported.filter((id) => {
    if (isOnlineCheckoutMethod(id)) return Boolean(pay.marketplace);
    if (id === "link") return Boolean(pay.payment_link);
    if (id === "transfer") return Boolean(pay.account_number);
    return true;
  });
  const online = next.some((id) => isOnlineCheckoutMethod(id));
  const rest = next.filter((id) => !isOnlineCheckoutMethod(id));
  const collapsed: PaymentMethodId[] = online ? ["bachs", ...rest] : rest;
  return collapsed;
}

export function checkoutMethodAllowed(method: string, supported: PaymentMethodId[], pay: PublicPay) {
  const id = normalizeMethod(method);
  if (!id) return false;
  const methods = checkoutMethods(supported, pay);
  if (methods.includes(id)) return true;
  return isOnlineCheckoutMethod(id) && methods.includes("bachs");
}

export function methodFromOrder(order: { note?: string | null; transactions?: Array<{ gateway?: string | null }> | null }) {
  const gateway = order.transactions?.[0]?.gateway;
  if (gateway) return normalizeMethod(gateway) || String(gateway);
  const match = String(order.note || "").match(/Payment:\s*([a-z0-9_-]+)/i);
  return match ? normalizeMethod(match[1]) || match[1] : "transfer";
}
