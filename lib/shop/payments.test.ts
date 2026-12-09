import { describe, expect, it } from "vitest";
import { checkoutMethods, emptyPay, normalizeMethod, parsePayments, paymentLabel } from "./payments";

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
});
