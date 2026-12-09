export type OnboardingState = {
  started: boolean;
  complete: boolean;
  color_set: boolean;
  look_set: boolean;
};

export function parseOnboarding(raw: unknown): OnboardingState {
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    started: Boolean(data.started),
    complete: Boolean(data.complete),
    color_set: Boolean(data.color_set),
    look_set: Boolean(data.look_set),
  };
}

export function needsOnboarding(raw: unknown) {
  const state = parseOnboarding(raw);
  return state.started && !state.complete;
}
