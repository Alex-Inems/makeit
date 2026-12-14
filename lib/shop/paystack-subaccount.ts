import "server-only";
import { marketplacePaystackReady, platformFeePercent, platformPaystackSecret } from "@/lib/shop/platform-fee";
import type { ShopPayments } from "@/lib/shop/payments";

type PaystackBank = { name: string; code: string; active?: boolean; slug?: string };

export async function listPaystackBanks(): Promise<PaystackBank[]> {
  const secret = platformPaystackSecret();
  if (!secret) return [];
  const res = await fetch("https://api.paystack.co/bank?country=nigeria&currency=NGN", {
    headers: { Authorization: `Bearer ${secret}` },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as {
    status?: boolean;
    data?: Array<{ name?: string; code?: string; active?: boolean; slug?: string }>;
  };
  if (!res.ok || !json.status || !Array.isArray(json.data)) return [];
  return json.data
    .filter((row) => row.active !== false && row.code && row.name)
    .map((row) => ({ name: String(row.name), code: String(row.code), slug: row.slug, active: row.active }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function resolvePaystackAccount(accountNumber: string, bankCode: string) {
  const secret = platformPaystackSecret();
  if (!secret) return { ok: false as const, error: "Platform Paystack secret is not configured." };
  const params = new URLSearchParams({
    account_number: accountNumber.trim(),
    bank_code: bankCode.trim(),
  });
  const res = await fetch(`https://api.paystack.co/bank/resolve?${params}`, {
    headers: { Authorization: `Bearer ${secret}` },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as {
    status?: boolean;
    message?: string;
    data?: { account_number?: string; account_name?: string; bank_id?: number };
  };
  if (!res.ok || !json.status || !json.data?.account_name) {
    return { ok: false as const, error: json.message || "Could not verify account number." };
  }
  return {
    ok: true as const,
    account_number: String(json.data.account_number || accountNumber),
    account_name: String(json.data.account_name),
  };
}

/**
 * Create or update a Paystack subaccount so settlements go to the store's bank,
 * while the platform keeps `platformFeePercent()` of each charge.
 */
export async function ensureShopSubaccount(input: {
  shopName: string;
  shopEmail?: string | null;
  payments: ShopPayments;
}): Promise<ShopPayments> {
  const pay = { ...input.payments };
  if (!marketplacePaystackReady()) return pay;
  const bankCode = pay.settlement_bank_code.trim();
  const accountNumber = pay.account_number.trim();
  if (!bankCode || !accountNumber) return pay;

  const secret = platformPaystackSecret();
  const fee = platformFeePercent();
  const businessName = (pay.account_name || input.shopName || "Store").slice(0, 100);
  const body = {
    business_name: businessName,
    settlement_bank: bankCode,
    account_number: accountNumber,
    percentage_charge: fee,
    description: `MAKEIT store: ${input.shopName}`.slice(0, 200),
    primary_contact_email: input.shopEmail || undefined,
  };

  if (pay.paystack_subaccount_code) {
    const res = await fetch(`https://api.paystack.co/subaccount/${encodeURIComponent(pay.paystack_subaccount_code)}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        business_name: body.business_name,
        description: body.description,
        settlement_bank: bankCode,
        account_number: accountNumber,
        percentage_charge: fee,
        active: true,
        primary_contact_email: body.primary_contact_email,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      status?: boolean;
      message?: string;
      data?: { subaccount_code?: string; account_name?: string };
    };
    if (!res.ok || !json.status) {
      throw new Error(json.message || "Could not update store payout account on Paystack.");
    }
    if (json.data?.account_name && !pay.account_name) pay.account_name = json.data.account_name;
    return pay;
  }

  const res = await fetch("https://api.paystack.co/subaccount", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as {
    status?: boolean;
    message?: string;
    data?: { subaccount_code?: string; account_name?: string };
  };
  if (!res.ok || !json.status || !json.data?.subaccount_code) {
    throw new Error(json.message || "Could not create store payout account on Paystack.");
  }
  pay.paystack_subaccount_code = json.data.subaccount_code;
  if (json.data.account_name) pay.account_name = json.data.account_name;
  return pay;
}
