import { describe, expect, it } from "vitest";
import { digitalExt, hasDigitalFile, publicDigitalMeta } from "./digital-meta";

describe("digital product helpers", () => {
  it("maps common file types", () => {
    expect(digitalExt("application/pdf", "guide.PDF")).toBe("pdf");
    expect(digitalExt("", "pack.zip")).toBe("zip");
    expect(digitalExt("text/html", "x.html")).toBe("");
  });

  it("never exposes storage paths publicly", () => {
    expect(
      publicDigitalMeta({
        is_digital: true,
        digital_filename: "menu.pdf",
        digital_content_type: "application/pdf",
        digital_size_bytes: 1200,
      }),
    ).toEqual({
      is_digital: true,
      digital_filename: "menu.pdf",
      digital_content_type: "application/pdf",
      digital_size_bytes: 1200,
      has_file: true,
    });
    expect(hasDigitalFile({ digital_storage_path: "a/b", digital_filename: "menu.pdf" })).toBe(true);
  });
});
