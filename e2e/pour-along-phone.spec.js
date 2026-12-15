import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { USER, json, signIn } from "./helpers.js";

test.use({ serviceWorkers: "block", reducedMotion: "reduce" });

const examples = [
  { locale: "en", copy: en, amount: 100, strength: 25, oil: "23.75", ethanol: "60.75", total: "84.50", motion: "off" },
  { locale: "ar", copy: ar, amount: 30, strength: 20, oil: "5.70", ethanol: "19.44", total: "25.14", motion: "calm" },
];

for (const { locale, copy: { bench }, amount, strength, oil, ethanol, total, motion } of examples) {
  test(`${locale}: Pour Along keeps the weight and Next in view at the scale`, async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "phone layout");
    await signIn(page);
    await page.addInitScript(({ locale, amount, strength, motion }) => {
      localStorage.setItem("sh-locale", locale);
      localStorage.setItem("kyphira.motion", motion);
      sessionStorage.setItem("sh-bench", JSON.stringify({
        amount, unit: "ml", concPct: strength, densities: { oil: 0.95, ethanol: 0.81 },
      }));
    }, { locale, amount, strength, motion });
    await page.route(/\/(auth|rest)\/v1\//, (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/auth/v1/user") return json(route, USER);
      if (pathname === "/rest/v1/profiles") return json(route, [{ locale, onboarded_at: "2026-10-01T00:00:00Z" }]);
      return json(route, []);
    });
    await page.route("**/api/**", (route) => json(route, { plan: "free", features: [] }));
    await page.goto("/app/bench");
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");

    const heading = page.getByRole("heading", { level: 1 });
    const next = page.getByRole("button", { name: bench.next, exact: true });
    const steps = page.getByRole("list", { name: bench.tabs.label });
    const live = page.locator('main [role="status"][aria-atomic="true"]');
    await expect(steps.getByRole("listitem")).toHaveCount(7);
    await expect(live).toHaveAttribute("aria-live", "polite");

    async function checkStep(title, tab, grams) {
      await expect(heading).toHaveText(title);
      await expect(steps.locator('[aria-current="step"]')).toHaveAttribute("title", tab);
      await expect(next).toBeInViewport({ ratio: 1 });
      const box = await next.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(56);
      expect(box.y).toBeGreaterThanOrEqual(page.viewportSize().height * 2 / 3);
      if (grams === undefined) {
        await expect(live).toBeEmpty();
      } else {
        await expect(live).toHaveText(bench.targetAnnouncement.replace("{step}", title).replace("{grams}", grams));
      }
    }

    await checkStep(bench.prepare.title, bench.tabs.prepare);
    await page.getByRole("checkbox", { name: bench.prepare.confirm }).check();
    await next.click();
    await checkStep(bench.tare.title, bench.tabs.tare, "0.00");
    await page.getByRole("button", { name: bench.pour.tare }).click();
    await next.click();
    await checkStep(bench.oil.title, bench.tabs.oil, oil);
    const oilFigure = page.getByText(bench.oil.target, { exact: true }).locator("xpath=following-sibling::p[1]");
    await expect(oilFigure).toHaveText(`${oil}g`);
    await expect(oilFigure).toHaveAttribute("dir", "ltr");
    await expect(oilFigure).toHaveCSS("font-size", "96px");
    await page.getByLabel(bench.oil.actual).fill(oil);
    await next.click();
    await checkStep(bench.alcohol.title, bench.tabs.ethanol, ethanol);
    await expect(page.getByText(bench.alcohol.warning, { exact: true })).toBeInViewport();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize().width);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
    await page.evaluate(() => document.fonts.ready);
    const screenshot = info.outputPath(`pour-along-${locale}.png`);
    await page.screenshot({ path: screenshot });
    await info.attach("Alcohol step", { path: screenshot, contentType: "image/png" });

    await page.getByLabel(bench.alcohol.actual).fill(ethanol);
    await next.click();
    await checkStep(bench.mix.title, bench.tabs.mix);
    await next.click();
    await checkStep(bench.qc.title, bench.tabs.qc);
    await next.click();
    await checkStep(bench.label.title, bench.tabs.done);
    await expect(page.locator('[data-summary="total"] dd')).toHaveText(`${total} g`);
    await expect(next).toBeDisabled();
  });
}
