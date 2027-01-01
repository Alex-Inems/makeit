export type CampusFaqItem = { q: string; a: string };

export const CAMPUS_FAQ: CampusFaqItem[] = [
  {
    q: "When do I get it?",
    a: "As soon as payment is confirmed. The receipt is your key. There is nothing to ship and nothing to wait on.",
  },
  {
    q: "What is included?",
    a: "Each page lists what you get before you pay. Open it and read the outline for that course, event, or download.",
  },
  {
    q: "Can I ask a question?",
    a: "Yes. Use the contact page. A short question is better than staying stuck.",
  },
  {
    q: "What do I need to start?",
    a: "Only what that page names. You do not need to be advanced. Start at the first step and leave the rest until you are ready.",
  },
  {
    q: "Can I come back to it?",
    a: "Yes. After you pay, it stays with you, so you can return on a later day without asking again.",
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
  const store = name.trim() || "This store";
  const opening = lead.trim() || `${store} keeps each step small enough to finish.`;
  return [
    opening,
    `${store} takes one thing at a time. You start when you can, pause when a step needs another look, and come back later without losing your place. A busy week does not cancel what you paid for. It stays open, so the work waits for you.`,
    `The notes are written in plain language. Each step says what to try, what to leave alone, and how you will know that you understood it. If a line is unclear, ask. ${store} would rather answer a short question than leave you guessing.`,
    `You do not need to arrive advanced. Bring whatever that page names. Start with the first step, finish it, and let the next one wait until you are ready.`,
  ].join("\n\n");
}

export function campusParagraphs(value: string) {
  return value
    .split(/\n\s*\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export type CampusVoice = "course" | "event" | "digital" | "general";

export function campusVoice(kinds: Array<"download" | "stream" | "course" | "book" | "buy" | "register">): CampusVoice {
  const course = kinds.filter((kind) => kind === "course").length;
  const event = kinds.filter((kind) => kind === "register").length;
  const digital = kinds.filter((kind) => kind === "download" || kind === "stream").length;
  const top = Math.max(course, event, digital);
  if (!top) return "general";
  const winners = [course === top, event === top, digital === top].filter(Boolean).length;
  if (winners > 1) return "general";
  if (course === top) return "course";
  if (event === top) return "event";
  return "digital";
}

export function campusWords(voice: CampusVoice) {
  if (voice === "event") {
    return {
      kicker: "Upcoming",
      titleLead: "Join",
      cta: (name: string) => `Register for ${name}`,
      emptyCta: "See the events",
      board: "Next up",
      timeline: "Timeline",
      note: "The plan for this event.",
      grid: "The events.",
      all: "All events",
      empty: "No events yet.",
      reviews: "From people who went.",
      reviewsEmpty: "Reviews show here after someone attends.",
      faq: "Before you register.",
      profile: "From the host",
      more: "More events",
    };
  }
  if (voice === "digital") {
    return {
      kicker: "Instant access",
      titleLead: "From",
      cta: (name: string) => `Get ${name}`,
      emptyCta: "See the downloads",
      board: "Featured",
      timeline: "What's included",
      note: "What you get after payment.",
      grid: "The downloads.",
      all: "All downloads",
      empty: "No downloads yet.",
      reviews: "From buyers.",
      reviewsEmpty: "Reviews show here after someone buys.",
      faq: "Before you buy.",
      profile: "From the maker",
      more: "More downloads",
    };
  }
  if (voice === "general") {
    return {
      kicker: "Open now",
      titleLead: "From",
      cta: (name: string) => `Get ${name}`,
      emptyCta: "See everything",
      board: "Featured",
      timeline: "Outline",
      note: "What this includes.",
      grid: "The collection.",
      all: "See all",
      empty: "Nothing here yet.",
      reviews: "What people say.",
      reviewsEmpty: "Reviews show here after someone buys.",
      faq: "Before you pay.",
      profile: "From the owner",
      more: "More to see",
    };
  }
  return {
    kicker: "A small school",
    titleLead: "Learn with",
    cta: (name: string) => `Enroll in ${name}`,
    emptyCta: "See the courses",
    board: "Now enrolling",
    timeline: "Syllabus",
    note: "Self-paced. Open it after you enroll.",
    grid: "The courses.",
    all: "All courses",
    empty: "No courses yet.",
    reviews: "From the classroom.",
    reviewsEmpty: "Reviews show here after someone finishes.",
    faq: "Before you enroll.",
    profile: "From the teacher",
    more: "More courses",
  };
}
