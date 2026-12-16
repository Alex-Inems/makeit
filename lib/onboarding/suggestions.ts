import { SELL_KINDS } from "@/lib/onboarding/palette";

function possessive(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "Your";
  return /s$/i.test(trimmed) ? `${trimmed}'` : `${trimmed}'s`;
}

export const FIRST_NAME_SUGGESTIONS = ["Ada", "Tunde", "Amara", "Kai", "Zainab", "Leo"] as const;

export function shopNameSuggestions(input: {
  firstName: string;
  industry: string;
  sellMode: "digital" | "store";
}) {
  const first = input.firstName.trim() || "Your";
  const mine = possessive(first);
  if (input.sellMode === "digital") {
    return [`${mine} Downloads`, `${first} Digital`, `${first} Files`, `Studio ${first}`].slice(0, 4);
  }
  const kind = SELL_KINDS.find((row) => row.id === input.industry)?.label || "Shop";
  const byKind: Record<string, string[]> = {
    Clothes: [`${mine} Closet`, `${first} Wear`, `${mine} Fits`],
    Food: [`${mine} Kitchen`, `${first} Bites`, `${mine} Table`],
    Beauty: [`${mine} Glow`, `${first} Beauty`, `${mine} Shelf`],
    Phones: [`${mine} Tech`, `${first} Gadgets`, `${mine} Devices`],
    Home: [`${mine} Home`, `${first} Living`, `${mine} House`],
    Other: [`${mine} Shop`, `${first} Store`, `${mine} Market`],
  };
  const extras = byKind[kind] || byKind.Other;
  return [...extras, `${first} Co`].slice(0, 4);
}

export function taglineSuggestions(input: {
  shopName: string;
  industry: string;
  sellMode: "digital" | "store";
}) {
  const shop = input.shopName.trim() || "We";
  if (input.sellMode === "digital") {
    return ["Instant downloads after pay.", "Files ready when you are.", "Buy once. Keep forever.", `${shop} — yours in a tap.`].slice(
      0,
      4,
    );
  }
  const kind = SELL_KINDS.find((row) => row.id === input.industry)?.label || "Other";
  const byKind: Record<string, string[]> = {
    Clothes: ["Fresh fits. Ready to wear.", "Style that ships fast.", "New drops, every week."],
    Food: ["Fresh meals. Ready today.", "Cooked with care.", "Taste you’ll reorder."],
    Beauty: ["Glow starts here.", "Beauty that shows up.", "Skin-first picks."],
    Phones: ["Gadgets you can trust.", "Tech that works.", "Phones & more, sorted."],
    Home: ["Make home feel better.", "Pieces for everyday living.", "Comfort, delivered."],
    Other: ["Open for orders.", "Quality you can feel.", "Made for you."],
  };
  const extras = byKind[kind] || byKind.Other;
  return [...extras, `${shop} — order now.`].slice(0, 4);
}
