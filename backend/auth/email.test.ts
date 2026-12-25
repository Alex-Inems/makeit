import { describe, expect, it } from "vitest";
import { isValidEmail, normalizeEmail } from "./email";

describe("isValidEmail", () => {
  it("accepts normal addresses", () => {
    expect(isValidEmail("you@email.com")).toBe(true);
    expect(isValidEmail("Ada.Okafor+shop@gmail.com")).toBe(true);
  });

  it("rejects incomplete structure", () => {
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("you@")).toBe(false);
    expect(isValidEmail("you@mail")).toBe(false);
    expect(isValidEmail("@email.com")).toBe(false);
    expect(isValidEmail("you email@email.com")).toBe(false);
    expect(isValidEmail("you@@email.com")).toBe(false);
  });

  it("normalizes before checks", () => {
    expect(normalizeEmail("  You@Email.COM ")).toBe("you@email.com");
    expect(isValidEmail("  You@Email.COM ")).toBe(true);
  });
});
