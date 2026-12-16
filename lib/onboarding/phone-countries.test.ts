import { describe, expect, it } from "vitest";
import {
  nationalDigits,
  phoneCountryByCode,
  validWhatsAppForCountry,
  whatsappDigitsForCountry,
} from "./phone-countries";

describe("phone countries", () => {
  it("accepts Nigeria local and builds wa digits", () => {
    const ng = phoneCountryByCode("NG");
    expect(validWhatsAppForCountry(ng, "0803 000 0000")).toBe(true);
    expect(validWhatsAppForCountry(ng, "8030000000")).toBe(true);
    expect(whatsappDigitsForCountry(ng, "08030000000")).toBe("2348030000000");
  });

  it("accepts Ghana and UK formats", () => {
    const gh = phoneCountryByCode("GH");
    const gb = phoneCountryByCode("GB");
    expect(validWhatsAppForCountry(gh, "024 000 0000")).toBe(true);
    expect(whatsappDigitsForCountry(gh, "0240000000")).toBe("233240000000");
    expect(validWhatsAppForCountry(gb, "7400 000000")).toBe(true);
    expect(whatsappDigitsForCountry(gb, "7400000000")).toBe("447400000000");
  });

  it("strips dial code if pasted with country code", () => {
    const ng = phoneCountryByCode("NG");
    expect(nationalDigits(ng, "+234 803 000 0000")).toBe("8030000000");
    expect(validWhatsAppForCountry(ng, "+2348030000000")).toBe(true);
  });
});
