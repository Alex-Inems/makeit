import "server-only";

import type { AccountRecord } from "@/lib/auth/store";

type PendingShop = {
  id: string;
  name: string;
  shop_domain: string;
  email: string;
};

type PendingSignup = {
  account: AccountRecord;
  shop: PendingShop;
  startedAt: number;
};

const pending = new Map<string, PendingSignup>();
const PENDING_TTL_MS = 60_000;

export function notePendingSignup(input: {
  accountId: string;
  email: string;
  firstName: string | null;
  passwordHash: string;
  shop: PendingShop;
}) {
  pending.set(input.accountId, {
    account: {
      id: input.accountId,
      email: input.email,
      password_hash: input.passwordHash,
      first_name: input.firstName,
      last_name: null,
    },
    shop: input.shop,
    startedAt: Date.now(),
  });
}

export function clearPendingSignup(accountId: string) {
  pending.delete(accountId);
}

export function pendingAccountById(id: string): AccountRecord | null {
  const row = pending.get(id);
  if (!row) return null;
  if (Date.now() - row.startedAt > PENDING_TTL_MS) {
    pending.delete(id);
    return null;
  }
  return row.account;
}

export function pendingAccountByEmail(email: string): AccountRecord | null {
  const needle = email.trim().toLowerCase();
  for (const row of pending.values()) {
    if (row.account.email === needle) {
      if (Date.now() - row.startedAt > PENDING_TTL_MS) {
        pending.delete(row.account.id);
        return null;
      }
      return row.account;
    }
  }
  return null;
}

export function pendingShopForAccount(accountId: string, shopId?: string | null): PendingShop | null {
  const row = pending.get(accountId);
  if (!row) return null;
  if (Date.now() - row.startedAt > PENDING_TTL_MS) {
    pending.delete(accountId);
    return null;
  }
  if (shopId && row.shop.id !== shopId) return null;
  return row.shop;
}
