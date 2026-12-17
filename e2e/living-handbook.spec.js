import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";

// Phase 9, the living handbook: the live bench works with and without
// JavaScript, guides turn like pages, motion respects the reader, and the
// new pages are accessible in both languages.

const readout = (page) => page.getByRole("status").locator(".readout");

for (const [path, messages] of [["/", en], ["/ar", ar]]) {
  test(`${path} voice controls include the visible recipe and language labels`, async ({ page }) => {
    await page.goto(path);
    const recipe = page.locator("[data-home-bench] a");
    const language = page.locator(".k-public-language a");
    await expect(recipe).toHaveAccessibleName(new RegExp(`^${messages.site.home.bench.full}( |$)`));
    await expect(language).toHaveAccessibleName(path === "/ar" ? /^EN / : /ع/);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the home page shows the worked example on the bench", async ({ page }) => {
    await page.goto("/");
    await expect(readout(page)).toHaveText(["23.75 g", "60.75 g", "84.50 g"]);
    await expect(page.getByRole("link", { name: en.site.home.bench.open })).toHaveAttribute("href", "/bench?size=100&unit=ml&conc=25&ref=home");
  });
});

test("the live bench pours the handbook's figures for the chosen bottle", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "50 mL" }).click();
  await page.getByRole("button", { name: "30 Extrait" }).click();
  await expect(readout(page)).toHaveText(["14.25 g", "28.35 g", "42.60 g"]);
  await expect(page.getByRole("link", { name: en.site.home.bench.open })).toHaveAttribute("href", "/bench?size=50&unit=ml&conc=30&ref=home");
});

test("a guide turns to the next one", async ({ page }) => {
  await page.goto("/library/why-weigh");
  await page.getByRole("navigation", { name: en.site.guides.more }).getByRole("link").last().click();
  await expect(page).toHaveURL(/\/library\/the-calculation$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The calculation");
});

test("reduced motion turns the reading hairline and pours off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library/the-calculation");
  await expect(page.locator(".read-progress")).toBeHidden();
  await page.goto("/");
  expect(await page.locator("[data-home-bench] svg.kx-flacon").evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
});

for (const [path, lang] of [["/", "en"], ["/ar", "ar"], ["/library/the-calculation", "en"], ["/ar/library/the-calculation", "ar"], ["/pricing", "en"], ["/ar/library", "ar"]]) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1500))])); // entrances settle first: axe must not read a half-faded colour
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(axe.violations).toEqual([]);
    if (path === "/ar/library") {
      const placeholder = await page.locator("#guide-search").evaluate((input) => getComputedStyle(input, "::placeholder").color);
      expect(placeholder).toBe("rgb(95, 88, 82)");
    }
  });
}

test("Arabic home: the bench in Arabic, numbers left to right", async ({ page }) => {
  await page.goto("/ar");
  await expect(page.getByRole("figure").getByText(ar.site.home.bench.label, { exact: true }).first()).toBeVisible();
  await expect(readout(page).first()).toHaveAttribute("dir", "ltr");
});
