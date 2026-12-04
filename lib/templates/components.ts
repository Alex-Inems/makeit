export type DetectedComponent = {
  name: string;
  kind: string;
  notes?: string;
  path?: string | null;
  source: "live" | "html" | "source";
};

const SOURCE_PATTERNS: Array<{ kind: string; name: string; re: RegExp }> = [
  { kind: "nav", name: "Navigation", re: /<nav\b|role=["']navigation["']|navbar|site-header|<Header\b|<Navbar\b/i },
  { kind: "hero", name: "Hero", re: /hero|jumbotron|masthead|banner|<h1\b|<Hero\b/i },
  { kind: "cta", name: "Call to action", re: /get started|book now|sign up|buy now|shop now|contact us|learn more|<Button\b/i },
  { kind: "features", name: "Features / services", re: /feature|services|why[- ]choose|benefits|<Features\b/i },
  { kind: "about", name: "About", re: /id=["']about["']|<section[^>]*about|<About\b/i },
  { kind: "contact", name: "Contact", re: /id=["']contact["']|<form\b|<Contact\b|contact us/i },
  { kind: "footer", name: "Footer", re: /<footer\b|site-footer|<Footer\b/i },
  { kind: "pricing", name: "Pricing", re: /pricing|<Pricing\b/i },
  { kind: "testimonials", name: "Testimonials", re: /testimonial|<Testimonials\b/i },
  { kind: "menu", name: "Menu", re: /id=["']menu["']|class=["'][^"']*menu/i },
  { kind: "gallery", name: "Gallery", re: /gallery|portfolio-grid/i },
];

export const LANDING_FILE_CANDIDATES = [
  "index.html",
  "public/index.html",
  "src/index.html",
  "docs/index.html",
  "dist/index.html",
  "app/page.tsx",
  "app/page.jsx",
  "src/app/page.tsx",
  "src/app/page.jsx",
  "pages/index.tsx",
  "pages/index.jsx",
  "src/pages/index.tsx",
  "src/App.tsx",
  "src/App.jsx",
  "src/App.vue",
];

export function detectComponentsFromSource(content: string, filePath: string): DetectedComponent[] {
  return SOURCE_PATTERNS.filter((pattern) => pattern.re.test(content)).map((pattern) => ({
    kind: pattern.kind,
    name: pattern.name,
    path: filePath,
    source: "source" as const,
    notes: `Found in ${filePath}`,
  }));
}

export function mergeComponents(groups: DetectedComponent[][]): DetectedComponent[] {
  const byKind = new Map<string, DetectedComponent>();
  for (const group of groups) {
    for (const item of group) {
      if (!byKind.has(item.kind)) byKind.set(item.kind, item);
    }
  }
  return [...byKind.values()];
}

export function landingAssessment(components: DetectedComponent[]) {
  const kinds = new Set(components.map((item) => item.kind));
  const hasHero = kinds.has("hero");
  const hasNav = kinds.has("nav");
  const hasSupport = ["footer", "cta", "features", "contact", "about"].some((kind) => kinds.has(kind));
  const hasLandingPage = hasHero && components.length >= 2;
  const hasMajorComponents = hasHero && components.length >= 3 && (hasNav || hasSupport);
  const missing: string[] = [];
  if (!hasHero) missing.push("hero");
  if (!hasNav) missing.push("navigation");
  if (!hasSupport) missing.push("footer, CTA, features, or contact");
  if (components.length < 3) missing.push("enough page sections");
  return { hasLandingPage, hasMajorComponents, missing: [...new Set(missing)], kinds: [...kinds] };
}
