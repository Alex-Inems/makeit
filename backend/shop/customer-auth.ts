import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64, SCRYPT_PARAMS).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string | null | undefined) {
  if (!stored) return false;
  const [algo, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  try {
    const next = scryptSync(password, salt, 64, SCRYPT_PARAMS);
    const prev = Buffer.from(hash, "hex");
    if (prev.length !== next.length) return false;
    return timingSafeEqual(prev, next);
  } catch {
    return false;
  }
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function customerAccountsEnabled(settings: { customer_accounts?: unknown } | null | undefined) {
  const raw = settings?.customer_accounts;
  const type =
    raw && typeof raw === "object" ? String((raw as { type?: string }).type || "optional") : String(raw || "optional");
  return type !== "disabled";
}

export function fingerprintGuest(token: string) {
  return createHash("sha256").update(token).digest("hex").slice(0, 12);
}
