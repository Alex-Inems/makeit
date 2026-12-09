import { describe, expect, it } from "vitest";
import { digitsOnly, phoneFromText, validPhone, whatsappHref } from "./model";

describe("phone and WhatsApp", () => {
  it("accepts Nigerian numbers", () => {
    expect(validPhone("0803 000 0000")).toBe(true);
    expect(validPhone("+2348030000000")).toBe(true);
    expect(validPhone("123")).toBe(false);
  });

  it("builds an international wa.me link", () => {
    expect(whatsappHref("08030000000", "Hello")).toBe("https://wa.me/2348030000000?text=Hello");
    expect(digitsOnly("+234 803 000 0000")).toBe("2348030000000");
  });

  it("finds a number inside contact copy", () => {
    expect(phoneFromText("WhatsApp / phone: 0803 111 2222")).toBe("0803 111 2222");
    expect(phoneFromText("No number here")).toBe("");
  });
});
