import { createHmac, timingSafeEqual } from "crypto";

const WEBHOOK_TOLERANCE_SECONDS = 300;

const ORDER_UUID =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** Order id from Inline refs like `makeit-{uuid}` or retry refs `makeit-{uuid}-{suffix}`. */
export function orderIdFromPaystackReference(reference: string): string {
  const ref = reference.trim();
  const uuid = new RegExp(`^makeit-(${ORDER_UUID})(?:-[A-Za-z0-9]+)?$`, "i").exec(ref);
  if (uuid?.[1]) return uuid[1];
  const match = /^makeit-(.+)$/i.exec(ref);
  return match?.[1]?.trim() || "";
}

export function paystackReferencesFromNote(note: string | null | undefined): string[] {
  return [...new Set(String(note || "").match(/makeit-[A-Za-z0-9._-]+/gi) || [])];
}

export function checkoutPaystackReference(orderId: string, retry = false) {
  const id = orderId.trim();
  if (!retry) return `makeit-${id}`.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 100);
  return `makeit-${id}-${Date.now().toString(36)}`.slice(0, 100);
}

/**
 * New dashboard signing: Paystack-Signature: t=…,v1=whk_…:hex
 * HMAC-SHA512 of `${t}.${rawBody}` with whsec_ secret.
 */
export function verifyPaystackWebhookSignature(
  rawBody: Buffer | string,
  header: string | null | undefined,
  secrets: string[],
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (!header || !secrets.length) return false;
  const body = typeof rawBody === "string" ? Buffer.from(rawBody, "utf8") : rawBody;

  let t: number | null = null;
  const entries: { kid: string; hex: string }[] = [];
  for (const part of header.split(",")) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key === "t") {
      if (t !== null || !/^[0-9]+$/.test(value)) return false;
      t = Number(value);
    } else if (key === "v1") {
      const j = value.indexOf(":");
      if (j !== -1) entries.push({ kid: value.slice(0, j), hex: value.slice(j + 1) });
    }
  }
  if (t === null || entries.length === 0) return false;
  if (Math.abs(nowSeconds - t) > WEBHOOK_TOLERANCE_SECONDS) return false;

  for (const secret of secrets) {
    const expected = createHmac("sha512", secret).update(`${t}.`).update(body).digest();
    for (const { hex } of entries) {
      if (!/^[0-9a-f]{128}$/.test(hex)) continue;
      try {
        if (timingSafeEqual(expected, Buffer.from(hex, "hex"))) return true;
      } catch {
        /* length mismatch */
      }
    }
  }
  return false;
}

/** Legacy header: x-paystack-signature = HMAC-SHA512(rawBody, secretKey). */
export function verifyLegacyPaystackSignature(
  rawBody: Buffer | string,
  header: string | null | undefined,
  secretKeys: string[],
): boolean {
  if (!header || !/^[0-9a-f]{128}$/.test(header) || !secretKeys.length) return false;
  const body = typeof rawBody === "string" ? Buffer.from(rawBody, "utf8") : rawBody;
  const provided = Buffer.from(header, "hex");
  for (const secret of secretKeys) {
    if (!secret.trim()) continue;
    const expected = createHmac("sha512", secret.trim()).update(body).digest();
    try {
      if (timingSafeEqual(expected, provided)) return true;
    } catch {
      /* length mismatch */
    }
  }
  return false;
}
