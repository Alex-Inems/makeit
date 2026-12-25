import { describe, expect, it } from "vitest";
import { gridImageSrc } from "./images";

describe("grid images", () => {
  it("points a product upload at the smaller file", () => {
    const src = "https://cdn.example/storage/v1/object/public/storefront/shop/products/6f1b2c3d-4e5f-6789-abcd-ef0123456789.jpg";
    expect(gridImageSrc(src)).toBe(
      "https://cdn.example/storage/v1/object/public/storefront/shop/products/6f1b2c3d-4e5f-6789-abcd-ef0123456789.grid.webp",
    );
  });

  it("leaves pasted image urls alone", () => {
    expect(gridImageSrc("https://images.example/shoe.jpg")).toBe("https://images.example/shoe.jpg");
  });
});
