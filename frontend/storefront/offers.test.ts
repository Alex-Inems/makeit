import { describe, expect, it } from "vitest";
import { emptyPay } from "@/lib/shop/payments";
import { offerLines, OFFER_RETURNS } from "./offers";

const pay = emptyPay;

describe("offer lines", () => {
  it("mentions the city and pay on delivery when both are set", () => {
    expect(offerLines({ city: "Lagos", payments: ["cash", "transfer"], pay })).toEqual([
      "Delivery from Lagos",
      "Pay on delivery available",
      OFFER_RETURNS,
    ]);
  });

  it("falls back when the store has no city or payment method", () => {
    expect(offerLines({ city: null, payments: [], pay })).toEqual([
      "Fast delivery",
      "Secure checkout",
      OFFER_RETURNS,
    ]);
  });
});
