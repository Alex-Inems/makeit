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
    expect(normalizeMethod("bachs")).toBe("bachs");
    expect(normalizeMethod("cod")).toBe("cash");
  });

  it("labels online pay methods together", () => {
    expect(paymentLabel("card")).toBe("Pay online");
    expect(paymentLabel("opay")).toBe("Pay online");
    expect(paymentLabel("paystack")).toBe("Pay online");
    expect(paymentLabel("bachs")).toBe("Pay online");
  });

  it("filters checkout methods for marketplace", () => {
    const pay = parsePayments({
      supported: ["card", "opay", "transfer"],
      bachs_account_id: "acct_x",
      bachs_payout_destination_status: "approved",
      account_number: "0123456789",
    });
    const pub = publicPay(pay, { accountId: "acct_x", destinationStatus: "approved" });
    const methods = checkoutMethods(pay.supported, {
      ...pub,
      marketplace: true,
    });
    expect(methods).toContain("bachs");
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

  it("does not expose online pay without an approved payout destination", () => {
    const pay = parsePayments({
      supported: ["card", "opay", "transfer"],
      account_number: "0123456789",
    });
    const pub = publicPay(pay);
    expect(pub.marketplace).toBe(false);
    expect(pub.paystack_public_key).toBe("");
    expect(pub.paystack_subaccount_code).toBe("");
  });

  it("redacts secrets", () => {
    const redacted = redactPaymentsForClient({
      paystack_public_key: "pk_test_x",
      paystack_secret_key: "sk_test_secret",
      bachs_account_id: "acct_demo",
      bachs_payout_destination_status: "approved",
    });
    expect(redacted.paystack_secret_key).toBe("");
    expect(redacted.paystack_public_key).toBe("");
    expect(redacted.marketplace_ready).toBe(true);
  });
});
