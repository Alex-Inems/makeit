import { describe, expect, it } from "vitest";
import { digitsOnly, listableProducts, phoneFromText, productHasImage, validPhone, whatsappHref } from "./model";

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

describe("product photos", () => {
  it("hides products that have no image src", () => {
    expect(productHasImage({ product_media: [] })).toBe(false);
    expect(productHasImage({ product_media: [{ src: "" }] })).toBe(false);
    expect(productHasImage({ product_media: [{ src: "https://cdn.example/shoe.jpg" }] })).toBe(true);
    expect(
      listableProducts([
        { handle: "bare", product_media: [] },
        { handle: "shown", product_media: [{ src: "/shoe.jpg" }] },
      ]).map((item) => item.handle),
    ).toEqual(["shown"]);
  });
});
