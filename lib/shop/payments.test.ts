import { describe, expect, it } from "vitest";
import {
  checkoutMethods,
  emptyPay,
  normalizeMethod,
  parsePayments,
  paymentLabel,
  publicPay,
  redactPaymentsForClient,
} from "./payments";

describe("payments", () => {
  it("maps Nigerian wallets onto bank transfer", () => {
    expect(normalizeMethod("opay")).toBe("transfer");
    expect(normalizeMethod("Palmpay")).toBe("transfer");
    expect(normalizeMethod("card")).toBe("paystack");
  });

  it("labels methods for shoppers", () => {
    expect(paymentLabel("transfer")).toBe("Bank transfer");
    expect(paymentLabel("paystack")).toBe("Paystack");
    expect(paymentLabel("link")).toBe("Payment link");
  });

  it("keeps Paystack off checkout until a key or link exists", () => {
    const pay = parsePayments({ supported: ["card", "transfer", "link"], test_mode: true });
    expect(pay.supported).toEqual(["paystack", "transfer", "link"]);
    expect(checkoutMethods(pay.supported, emptyPay)).toEqual(["transfer"]);
    expect(checkoutMethods(pay.supported, { ...emptyPay, payment_link: "https://paystack.com/pay/demo" })).toEqual([
      "paystack",
      "transfer",
      "link",
    ]);
  });

  it("never exposes the Paystack secret to clients", () => {
    const pay = parsePayments({
      paystack_public_key: "pk_test_x",
      paystack_secret_key: "sk_test_secret",
    });
    expect(publicPay(pay).paystack_public_key).toBe("pk_test_x");
    expect("paystack_secret_key" in publicPay(pay)).toBe(false);
    const redacted = redactPaymentsForClient(pay);
    expect(redacted.paystack_secret_key).toBe("");
    expect(redacted.paystack_secret_configured).toBe(true);
  });
});

