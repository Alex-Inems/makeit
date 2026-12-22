import { platformFeePercent, platformPaystackPublicKey } from "@/lib/shop/platform-fee";

export const PAYMENT_METHOD_IDS = ["card", "opay", "transfer", "cash", "paystack", "link"] as const;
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
  /** Paystack bank code for settlement (e.g. 057 for Zenith). */
  settlement_bank_code: string;
  /** Paystack subaccount code ACCT_… — settlements go here; platform keeps the fee %. */
  paystack_subaccount_code: string;
  paystack_public_key: string;
  /** Server-only. Never send to the browser — use redactPaymentsForClient. */
  paystack_secret_key: string;
  payment_link: string;
};

export type PublicPay = {
  bank_name: string;
  account_name: string;
  account_number: string;
  bank_note: string;
  paystack_public_key: string;
  payment_link: string;
  /** Marketplace split ready — charge with platform key + subaccount. */
  marketplace: boolean;
  paystack_subaccount_code: string;
  platform_fee_percent: number;
  settlement_bank_code: string;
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
  platform_fee_percent: 2,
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
  if (id === "card") return "Pay online";
  if (id === "opay") return "Pay online";
  if (id === "paystack") return "Pay online";
  if (id === "link") return "Payment link";
  return value;
}

export function paymentHint(id: PaymentMethodId) {
  if (id === "transfer") return "Send to the account shown after you place the order";
  if (id === "cash") return "Pay when the order arrives";
  if (id === "card" || id === "opay" || id === "paystack") {
    return "Card, OPay, Pocket, bank — pick inside Paystack";
  }
  return "Opens the store’s payment link";
}

/**
 * Channels for Paystack Inline.
 * Online checkout leaves channels open so Paystack shows Card / OPay / Pocket / bank.
 */
export function paystackChannelsForMethod(method: PaymentMethodId): string[] | undefined {
  if (method === "card" || method === "opay" || method === "paystack") return undefined;
  return undefined;
}

export function isPaystackCheckoutMethod(method: PaymentMethodId) {
  return method === "card" || method === "opay" || method === "paystack";
}

function envPaystackPublicKey() {
  return platformPaystackPublicKey();
}

function envPaystackSecretKey() {
  return process.env.PAYSTACK_SECRET_KEY?.trim() || "";
}

export function parsePayments(raw: unknown): ShopPayments {
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    provider: String(data.provider || "paystack"),
    test_mode: Boolean(data.test_mode),
    supported: normalizeMethods(data.supported),
    bank_name: String(data.bank_name || "").trim(),
    account_name: String(data.account_name || "").trim(),
    account_number: String(data.account_number || "").trim(),
    bank_note: String(data.bank_note || "").trim() || DEFAULT_BANK_NOTE,
    settlement_bank_code: String(data.settlement_bank_code || "").trim(),
    paystack_subaccount_code: String(data.paystack_subaccount_code || "").trim(),
    // Shop overrides only — never silently inherit platform keys here (that routed money to MAKEIT).
    paystack_public_key: String(data.paystack_public_key || "").trim(),
    paystack_secret_key: String(data.paystack_secret_key || "").trim(),
    payment_link: String(data.payment_link || data.link || "").trim(),
  };
}

export function publicPay(pay: ShopPayments): PublicPay {
  const platformPk = envPaystackPublicKey();
  const hasSubaccount = Boolean(pay.paystack_subaccount_code);
  // Marketplace split: platform key + store subaccount. Never charge platform alone.
  const marketplace = Boolean(hasSubaccount && platformPk);
  let paystack_public_key = "";
  if (marketplace) {
    paystack_public_key = platformPk;
  } else if (pay.paystack_public_key) {
    // Legacy: store's own Paystack account (full settlement to that account).
    paystack_public_key = pay.paystack_public_key;
  }
  return {
    bank_name: pay.bank_name,
    account_name: pay.account_name,
    account_number: pay.account_number,
    bank_note: pay.bank_note,
    paystack_public_key,
    payment_link: pay.payment_link,
    marketplace,
    paystack_subaccount_code: marketplace ? pay.paystack_subaccount_code : "",
    platform_fee_percent: platformFeePercent(),
    settlement_bank_code: pay.settlement_bank_code,
  };
}

/** Strip secrets before settings JSON reaches the browser. */
export function redactPaymentsForClient(raw: unknown) {
  const pay = parsePayments(raw);
  const shopSecret = String(
    raw && typeof raw === "object" ? (raw as Record<string, unknown>).paystack_secret_key || "" : "",
  ).trim();
  return {
    ...pay,
    paystack_secret_key: "",
    paystack_secret_configured: Boolean(shopSecret || envPaystackSecretKey()),
    marketplace_ready: Boolean(pay.paystack_subaccount_code),
    platform_fee_percent: platformFeePercent(),
  };
}

export function checkoutMethods(supported: PaymentMethodId[], pay: PublicPay) {
  const next = supported.filter((id) => {
    if (id === "card" || id === "opay" || id === "paystack") {
      // Marketplace: need platform key + store subaccount (publicPay blanks the key otherwise).
      if (pay.marketplace) return Boolean(pay.paystack_public_key && pay.paystack_subaccount_code);
      // Legacy store-owned Paystack keys or payment link only — never platform-alone.
      return Boolean(pay.paystack_public_key || pay.payment_link);
    }
    if (id === "link") return Boolean(pay.payment_link);
    if (id === "transfer") return Boolean(pay.account_number);
    return true;
  });
  // Collapse Card / OPay / paystack into one "Pay online" choice — channels live in Paystack.
  const online = next.some((id) => id === "card" || id === "opay" || id === "paystack");
  const rest = next.filter((id) => id !== "card" && id !== "opay" && id !== "paystack");
  const collapsed: PaymentMethodId[] = online ? ["paystack", ...rest] : rest;
  return collapsed;
}

export function checkoutMethodAllowed(method: string, supported: PaymentMethodId[], pay: PublicPay) {
  const id = normalizeMethod(method);
  if (!id) return false;
  const methods = checkoutMethods(supported, pay);
  if (methods.includes(id)) return true;
  return isPaystackCheckoutMethod(id) && methods.includes("paystack");
}

export function methodFromOrder(order: { note?: string | null; transactions?: Array<{ gateway?: string | null }> | null }) {
  const gateway = order.transactions?.[0]?.gateway;
  if (gateway) return normalizeMethod(gateway) || String(gateway);
  const match = String(order.note || "").match(/Payment:\s*([a-z0-9_-]+)/i);
  return match ? normalizeMethod(match[1]) || match[1] : "transfer";
}
