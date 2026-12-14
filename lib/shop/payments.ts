export const PAYMENT_METHOD_IDS = ["transfer", "cash", "paystack", "link"] as const;
export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number];

const ALIAS: Record<string, PaymentMethodId> = {
  transfer: "transfer",
  bank: "transfer",
  opay: "transfer",
  palmpay: "transfer",
  moniepoint: "transfer",
  kuda: "transfer",
  cash: "cash",
  cod: "cash",
  pod: "cash",
  card: "paystack",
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
};

export const emptyPay: PublicPay = {
  bank_name: "",
  account_name: "",
  account_number: "",
  bank_note: "",
  paystack_public_key: "",
  payment_link: "",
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
  return out.length ? out : ["transfer", "cash"];
}

export function paymentLabel(value: string) {
  const id = normalizeMethod(value) || value.toLowerCase();
  if (id === "transfer") return "Bank transfer";
  if (id === "cash") return "Pay on delivery";
  if (id === "paystack") return "Paystack";
  if (id === "link") return "Payment link";
  return value;
}

export function paymentHint(id: PaymentMethodId) {
  if (id === "transfer") return "Any Nigerian bank, OPay, Palmpay, Moniepoint, or Kuda";
  if (id === "cash") return "Pay when the order arrives";
  if (id === "paystack") return "Card, bank, USSD, and wallets through Paystack";
  return "Opens the Paystack payment link you paste below";
}

function envPaystackPublicKey() {
  return process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY?.trim() || "";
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
    paystack_public_key: String(data.paystack_public_key || "").trim() || envPaystackPublicKey(),
    paystack_secret_key: String(data.paystack_secret_key || "").trim() || envPaystackSecretKey(),
    payment_link: String(data.payment_link || data.link || "").trim(),
  };
}

export function publicPay(pay: ShopPayments): PublicPay {
  return {
    bank_name: pay.bank_name,
    account_name: pay.account_name,
    account_number: pay.account_number,
    bank_note: pay.bank_note,
    paystack_public_key: pay.paystack_public_key || envPaystackPublicKey(),
    payment_link: pay.payment_link,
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
    // True if this shop saved a secret or the platform env secret is set.
    paystack_secret_configured: Boolean(shopSecret || envPaystackSecretKey()),
  };
}

export function checkoutMethods(supported: PaymentMethodId[], pay: PublicPay) {
  const next = supported.filter((id) => {
    if (id === "paystack") return Boolean(pay.paystack_public_key || pay.payment_link);
    if (id === "link") return Boolean(pay.payment_link);
    return true;
  });
  return next.length ? next : (["transfer", "cash"] as PaymentMethodId[]);
}

export function methodFromOrder(order: { note?: string | null; transactions?: Array<{ gateway?: string | null }> | null }) {
  const gateway = order.transactions?.[0]?.gateway;
  if (gateway) return normalizeMethod(gateway) || String(gateway);
  const match = String(order.note || "").match(/Payment:\s*([a-z0-9_-]+)/i);
  return match ? normalizeMethod(match[1]) || match[1] : "transfer";
}
