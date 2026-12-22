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

  it("labels online pay methods together", () => {
    expect(paymentLabel("card")).toBe("Pay online");
    expect(paymentLabel("opay")).toBe("Pay online");
    expect(paymentLabel("paystack")).toBe("Pay online");
  });

  it("filters checkout methods for marketplace", () => {
    const pay = parsePayments({
      supported: ["card", "opay", "transfer"],
      paystack_subaccount_code: "ACCT_x",
      account_number: "0123456789",
    });
    const pub = publicPay(pay);
    // Without platform public key in test env, marketplace is false unless key exists.
    const methods = checkoutMethods(pay.supported, {
      ...pub,
      marketplace: true,
      paystack_public_key: "pk_test",
      paystack_subaccount_code: "ACCT_x",
    });
    // Card + OPay collapse into one Paystack choice on checkout.
    expect(methods).toContain("paystack");
    expect(methods).not.toContain("card");
    expect(methods).not.toContain("opay");
    expect(methods).toContain("transfer");
    expect(checkoutMethods(["link"], emptyPay)).toEqual([]);
    expect(checkoutMethods(["card", "transfer", "cash"], emptyPay)).toEqual(["cash"]);
    expect(
      checkoutMethods(["transfer", "cash"], {
        ...emptyPay,
        account_number: "0123456789",
      }),
    ).toEqual(["transfer", "cash"]);
  });

  it("does not expose platform key without a store subaccount", () => {
    const pay = parsePayments({
      supported: ["card", "opay", "transfer"],
      account_number: "0123456789",
    });
    const pub = publicPay(pay);
    expect(pub.marketplace).toBe(false);
    expect(pub.paystack_subaccount_code).toBe("");
    // Shop-owned key still works for legacy setups.
    const own = publicPay(parsePayments({ paystack_public_key: "pk_store_own" }));
    expect(own.paystack_public_key).toBe("pk_store_own");
    expect(own.marketplace).toBe(false);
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
