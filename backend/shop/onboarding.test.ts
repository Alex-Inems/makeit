import { describe, expect, it } from "vitest";
import { needsOnboarding, parseOnboarding } from "./onboarding";

describe("onboarding", () => {
  it("does not force existing shops without a started flag", () => {
    expect(needsOnboarding(null)).toBe(false);
    expect(needsOnboarding({})).toBe(false);
    expect(needsOnboarding({ complete: true })).toBe(false);
  });

  it("resumes only when a new shop started and is not done", () => {
    expect(needsOnboarding({ started: true, complete: false })).toBe(true);
    expect(needsOnboarding({ started: true, complete: true })).toBe(false);
  });

  it("reads color_set from saved settings", () => {
    expect(parseOnboarding({ started: true, color_set: true }).color_set).toBe(true);
    expect(parseOnboarding({ started: true, look_set: true }).look_set).toBe(true);
    expect(parseOnboarding({ started: true }).look_set).toBe(false);
  });
});
