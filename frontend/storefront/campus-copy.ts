export type CampusFaqItem = { q: string; a: string };

export const CAMPUS_FAQ: CampusFaqItem[] = [
  {
    q: "When does the course open?",
    a: "As soon as payment is confirmed. The receipt is your key, and the lessons are waiting there. There is no delivery window and nothing to unpack.",
  },
  {
    q: "How many lessons?",
    a: "Each course page says how many lessons it holds before you enroll.",
  },
  {
    q: "Can I ask a question?",
    a: "Yes. The contact page reaches the teacher. A short question is better than staying stuck on one step.",
  },
  {
    q: "What do I need before the first lesson?",
    a: "A quiet hour and whatever the course page names. You do not need to be advanced. Start at lesson one and leave the rest until you are ready.",
  },
  {
    q: "Can I rewatch a lesson?",
    a: "Yes. The lessons stay with you after you enroll, so you can pause, rewind, and come back on a later day without asking again.",
  },
];

export function campusLines(value: unknown) {
  const rows = Array.isArray(value) ? value : typeof value === "string" ? value.split(/\n+/) : [];
  return rows.map((line) => String(line || "").trim()).filter(Boolean);
}

export function campusFaq(value: unknown): CampusFaqItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const row = item && typeof item === "object" ? (item as { q?: unknown; a?: unknown }) : {};
      return { q: String(row.q || "").trim(), a: String(row.a || "").trim() };
    })
    .filter((item) => item.q && item.a);
}

export function defaultCampusBio(name: string, lead: string) {
  const store = name.trim() || "This school";
  const opening = lead.trim() || `${store} keeps each lesson small enough to finish.`;
  return [
    opening,
    `${store} teaches one idea at a time. You watch when you can, pause when a step needs another look, and come back later without losing your place. A busy week does not cancel the course. The lessons stay open after you enroll, so the work waits for you instead of the other way around.`,
    `The notes are written in plain language. Each lesson says what to try, what to leave alone, and how you will know that you understood it. Nothing is dressed up to sound harder than it is. If a line is unclear, ask. ${store} would rather answer a short question than leave you guessing through the next video.`,
    `You do not need to arrive advanced. Bring the quiet hour the course asks for, and the tools named on the course page. Start with the first lesson, finish it, and let the next one wait until you are ready to give it the same attention.`,
  ].join("\n\n");
}

export function campusParagraphs(value: string) {
  return value
    .split(/\n\s*\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}
