import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// WCAG 2.2 A/AA checks on every kind of page, English and Arabic. Serious
// and critical violations fail; moderate/minor are printed for review.
const PAGES = ["/", "/ar", "/library", "/ar/library", "/library/the-calculation", "/ar/library/the-calculation", "/pricing", "/privacy", "/app", "/bench"];

// Measure the settled page: short time-based fades (the bench readout's tick)
// would otherwise be sampled mid-way. Scroll-tied animations never "finish".
// Animations the page holds paused (the home scene, driven by script where
// scroll timelines are missing, as in Firefox) never finish: wait at most 1 s.
const settled = (page) => page.evaluate(() => Promise.race([
  Promise.all(document.getAnimations()
    .filter((a) => a.timeline === document.timeline && Number.isFinite(a.effect?.getComputedTiming().endTime))
    .map((a) => a.finished.catch(() => {}))),
  new Promise((r) => setTimeout(r, 1000)),
]));

for (const path of PAGES) {
  test(`accessibility: ${path}`, async ({ page }, info) => {
    await page.goto(path);
    // The app keeps a few requests going (session, warm-up), so wait for its
    // first heading rather than for the network to go quiet.
    await page.locator("h1").first().waitFor();
    await page.waitForLoadState("load");
    await settled(page);
    await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1500))])); // entrances settle first: axe must not read a half-faded colour
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const summary = violations.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target}`);
    if (summary.length) info.annotations.push({ type: "axe", description: summary.join("\n") });
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id), summary.join("\n")).toEqual([]);
  });
}

// The dark edition (system preference, no saved choice) passes the same checks.
for (const path of ["/", "/ar", "/library", "/bench", "/library/the-calculation", "/pricing"]) {
  test(`accessibility, dark theme: ${path}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(path);
    await page.locator("h1").first().waitFor();
    await page.waitForLoadState("load");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(35, 32, 32)");
    await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1500))])); // entrances settle first: axe must not read a half-faded colour
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const summary = violations.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target}`);
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id), summary.join("\n")).toEqual([]);
  });
}
