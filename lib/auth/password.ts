import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

/** Interactive signup cost — still ≥2^14 ops, tuned for <100ms on typical hosts. */
const SIGNUP_N = 16384;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = (await scryptAsync(password, salt, 32, { N: SIGNUP_N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })) as Buffer;
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  if (stored.startsWith("pending:")) return false;
  try {
    const key = (await scryptAsync(password, Buffer.from(saltHex, "hex"), 32, {
      N: SIGNUP_N,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    })) as Buffer;
    const expected = Buffer.from(hashHex, "hex");
    if (key.length !== expected.length) return false;
    return timingSafeEqual(key, expected);
  } catch {
    // Legacy hashes used Node default scrypt params.
    try {
      const key = (await scryptAsync(password, Buffer.from(saltHex, "hex"), 32)) as Buffer;
      const expected = Buffer.from(hashHex, "hex");
      if (key.length !== expected.length) return false;
      return timingSafeEqual(key, expected);
    } catch {
      return false;
    }
  }
}
