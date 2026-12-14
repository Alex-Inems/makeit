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
  it("normalizes aliases", () => {
    expect(normalizeMethod("card")).toBe("card");
    expect(normalizeMethod("opay")).toBe("opay");
    expect(normalizeMethod("paystack")).toBe("paystack");
    expect(normalizeMethod("cod")).toBe("cash");
  });

  it("labels card and opay", () => {
    expect(paymentLabel("card")).toBe("Card");
    expect(paymentLabel("opay")).toBe("OPay / bank apps");
  });

  it("filters checkout methods for marketplace", () => {
    const pay = parsePayments({
      supported: ["card", "opay", "transfer"],
      paystack_subaccount_code: "ACCT_x",
      account_number: "0123456789",
    });
    const pub = publicPay(pay);
    // Without platform public key in test env, marketplace is false unless key exists.
    const methods = checkoutMethods(pay.supported, { ...pub, marketplace: true, paystack_public_key: "pk_test", paystack_subaccount_code: "ACCT_x" });
    expect(methods).toContain("card");
    expect(methods).toContain("opay");
    expect(checkoutMethods(["link"], emptyPay)).toEqual(["transfer", "cash"]);
  });

  it("redacts secrets", () => {
    const pay = parsePayments({
      paystack_public_key: "pk_test_x",
      paystack_secret_key: "sk_test_secret",
      paystack_subaccount_code: "ACCT_demo",
    });
    expect(publicPay(pay).paystack_public_key).toBeTruthy();
    expect("paystack_secret_key" in publicPay(pay)).toBe(false);
    const redacted = redactPaymentsForClient({
      paystack_public_key: "pk_test_x",
      paystack_secret_key: "sk_test_secret",
      paystack_subaccount_code: "ACCT_demo",
    });
    expect(redacted.paystack_secret_key).toBe("");
    expect(redacted.paystack_secret_configured).toBe(true);
    expect(redacted.marketplace_ready).toBe(true);
  });
});
