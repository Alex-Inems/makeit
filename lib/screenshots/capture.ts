import type { Browser, BrowserType, Page } from "playwright";
import type { DetectedComponent } from "@/lib/templates/components";

export type SiteCapture = {
  desktop: Buffer;
  mobile: Buffer;
  title: string;
  finalUrl: string;
  isLanding: boolean;
  components: DetectedComponent[];
  headings: string[];
};

async function launchBrowser(chromium: BrowserType): Promise<Browser> {
  const attempts: Array<{ channel?: "msedge" | "chrome" }> = [
    { channel: "msedge" },
    { channel: "chrome" },
    {},
  ];
  let last: unknown;
  for (const extra of attempts) {
    try {
      return await chromium.launch({ headless: true, ...extra });
    } catch (error) {
      last = error;
    }
  }
  throw last instanceof Error ? last : new Error("Could not launch a browser for screenshots");
}

async function analyzePage(page: Page) {
  return page.evaluate(() => {
    const textOf = (el: Element | null) => (el?.textContent || "").replace(/\s+/g, " ").trim();
    const q = (sel: string) => document.querySelector(sel);
    const all = (sel: string) => [...document.querySelectorAll(sel)];
    const bodyText = textOf(document.body);
    const headingText = all("h1,h2,h3")
      .map((el) => textOf(el))
      .filter(Boolean);

    const found: Array<{ kind: string; name: string; notes: string }> = [];
    const add = (kind: string, name: string, el: Element | null) => {
      if (!el || found.some((item) => item.kind === kind)) return;
      found.push({ kind, name, notes: textOf(el).slice(0, 80) });
    };

    add("nav", "Navigation", q("nav, [role=navigation], .navbar, .nav-menu, header .menu, #nav, #navbar"));
    add(
      "hero",
      "Hero",
      q("[class*=hero], [id=hero], [class*=jumbotron], [class*=banner], [class*=masthead], header h1, main h1, h1"),
    );
    add(
      "cta",
      "Call to action",
      all("a,button").find((el) =>
        /get started|start now|book|buy|shop|order|sign up|contact|learn more|reserve|request|demo/i.test(textOf(el)),
      ) ?? null,
    );
    add(
      "features",
      "Features / services",
      all("h2,h3").find((el) => /feature|service|what we|why (us|choose)|benefit/i.test(textOf(el))) ??
        q("[class*=feature], [id=features], [class*=service]"),
    );
    add("about", "About", all("h2,h3").find((el) => /^about/i.test(textOf(el))) ?? q("[id=about], [class*=about]"));
    add("contact", "Contact", q("form, [id=contact], [class*=contact]"));
    add("footer", "Footer", q("footer, .footer, #footer"));
    add(
      "pricing",
      "Pricing",
      all("h2,h3").find((el) => /pricing|plans/i.test(textOf(el))) ?? q("[id=pricing], [class*=pricing]"),
    );
    add("testimonials", "Testimonials", all("h2,h3").find((el) => /testimonial|review/i.test(textOf(el))) ?? q("[class*=testimonial]"));

    const hasHero = found.some((item) => item.kind === "hero") || Boolean(q("h1"));
    const dead = /404|page not found|site not found/i.test(`${document.title} ${bodyText.slice(0, 400)}`);
    const isLanding =
      !dead && hasHero && (found.length >= 2 || headingText.length >= 2) && bodyText.length > 80;

    return { title: document.title, isLanding, components: found, headings: headingText.slice(0, 12), dead };
  });
}

async function settle(page: Page) {
  await page.waitForLoadState("domcontentloaded").catch(() => undefined);
  await page.waitForTimeout(1200).catch(() => undefined);
}

export async function captureSiteShots(homepageUrl: string): Promise<SiteCapture | null> {
  if (!/^https?:\/\//i.test(homepageUrl)) return null;

  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    return null;
  }

  let browser: Browser | null = null;
  try {
    browser = await launchBrowser(chromium);
    const desktop = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    });
    desktop.setDefaultTimeout(20_000);
    await desktop.goto(homepageUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
    await settle(desktop);
    const analysis = await analyzePage(desktop);
    if (analysis.dead) return null;
    const desktopPng = await desktop.screenshot({ type: "png", fullPage: true });

    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    mobile.setDefaultTimeout(20_000);
    await mobile.goto(desktop.url(), { waitUntil: "domcontentloaded", timeout: 20_000 });
    await settle(mobile);
    const mobilePng = await mobile.screenshot({ type: "png", fullPage: true });

    return {
      desktop: Buffer.from(desktopPng),
      mobile: Buffer.from(mobilePng),
      title: analysis.title,
      finalUrl: desktop.url(),
      isLanding: analysis.isLanding,
      headings: analysis.headings,
      components: analysis.components.map((item) => ({ ...item, source: "live" as const })),
    };
  } catch {
    return null;
  } finally {
    await browser?.close();
  }
}
