import { createHmac } from "crypto";
import { describe, expect, it } from "vitest";
import {
  orderIdFromPaystackReference,
  verifyLegacyPaystackSignature,
  verifyPaystackWebhookSignature,
} from "./paystack-sig";

describe("paystack helpers", () => {
  it("parses makeit order refs", () => {
    expect(orderIdFromPaystackReference("makeit-abc-123")).toBe("abc-123");
    expect(orderIdFromPaystackReference("makeit-0ce5fc75-fb83-4f81-9c2a-1234567890ab")).toBe(
      "0ce5fc75-fb83-4f81-9c2a-1234567890ab",
    );
    expect(orderIdFromPaystackReference("makeit-0ce5fc75-fb83-4f81-9c2a-1234567890ab-lk3n2")).toBe(
      "0ce5fc75-fb83-4f81-9c2a-1234567890ab",
    );
    expect(orderIdFromPaystackReference("other")).toBe("");
  });

  it("verifies Paystack-Signature (whsec)", () => {
    const secret = "whsec_test_secret";
    const raw = Buffer.from('{"event":"charge.success"}', "utf8");
    const t = Math.floor(Date.now() / 1000);
    const hex = createHmac("sha512", secret).update(`${t}.`).update(raw).digest("hex");
    const header = `t=${t},v1=whk_demo:${hex}`;
    expect(verifyPaystackWebhookSignature(raw, header, [secret])).toBe(true);
    expect(verifyPaystackWebhookSignature(raw, header, ["wrong"])).toBe(false);
    expect(verifyPaystackWebhookSignature(raw, `t=${t - 9999},v1=whk_demo:${hex}`, [secret])).toBe(false);
  });

  it("verifies legacy x-paystack-signature", () => {
    const secret = "sk_test_secret";
    const raw = Buffer.from('{"event":"ping"}', "utf8");
    const hex = createHmac("sha512", secret).update(raw).digest("hex");
    expect(verifyLegacyPaystackSignature(raw, hex, [secret])).toBe(true);
    expect(verifyLegacyPaystackSignature(raw, hex, ["other"])).toBe(false);
  });
});
