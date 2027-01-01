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

for (const width of [null, 320]) {
  test.describe(width ? "320 px" : "default viewport", () => {
    for (const example of examples) checkPourAlong(example, width);
    if (!width) for (const example of examples) checkPourAlong({ ...example, motion: "full" }, width);
  });
}

function checkPourAlong({ locale, copy: { bench, units, calc }, amount, strength, oil, ethanol, total, motion }, width) {
  test(`${locale} (${motion}): Pour Along keeps the reading and Next in view at the scale`, async ({ page, isMobile }, info) => {
    test.skip(Boolean(width) && !isMobile, "narrow phone layout");
    test.setTimeout(60_000); // Includes axe, screenshots, and a second run with a reload.
    if (width) await page.setViewportSize({ ...page.viewportSize(), width });
    if (motion === "full") await page.emulateMedia({ reducedMotion: "no-preference" });
    await signIn(page);
    await page.addInitScript(({ locale, amount, strength, motion }) => {
      localStorage.setItem("sh-locale", locale);
      localStorage.setItem("kyphira.flag.motion", "1");
      localStorage.setItem("kyphira.flag.iosui", "1"); // the iPhone look visitors get
      localStorage.setItem("kyphira.motion", motion);
      sessionStorage.setItem("sh-bench", JSON.stringify({
        tier: "woody", amount, unit: "ml", concPct: strength, densities: { oil: 0.95, ethanol: 0.81 },
      }));
    }, { locale, amount, strength, motion });
    await page.route(/\/(auth|rest)\/v1\//, (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/auth/v1/user") return json(route, USER);
      if (pathname === "/rest/v1/profiles") return json(route, [{ locale, onboarded_at: "2026-10-01T00:00:00Z" }]);
      return json(route, []);
    });
    await page.route("**/api/**", (route) => {
      if (route.request().method() === "POST" && new URL(route.request().url()).pathname === "/api/batches") {
        return json(route, { batch: { batch_no: 1 } });
      }
      return json(route, { plan: "free", features: [] });
    });
    await page.goto("/app/bench");
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");

    const heading = page.getByRole("heading", { level: 1 });
    const next = page.getByRole("button", { name: bench.next, exact: true });
    const back = page.getByRole("button", { name: bench.back, exact: true });
    const footer = page.getByRole("contentinfo");
    const caution = page.getByRole("checkbox", { name: bench.prepare.confirm });
    const practice = page.getByRole("button", { name: bench.pour.practice, exact: true });
    const hold = page.getByRole("button", { name: bench.pour.hold, exact: true });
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
      if (!isMobile) return;
      if (grams === undefined) {
        await expect(live).toBeEmpty();
      } else {
        await expect(live).toHaveText(bench.targetAnnouncement.replace("{step}", title).replace("{grams}", grams));
      }
    }

    async function aboveFooter(control) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const controlBox = await control.boundingBox();
      const footerBox = await footer.boundingBox();
      expect(controlBox.y + controlBox.height).toBeLessThanOrEqual(footerBox.y);
    }

    async function screenshot(step) {
      await page.evaluate(() => document.fonts.ready);
      const path = info.outputPath(`pour-along-${locale}-${step}.png`);
      await page.screenshot({ path });
      await info.attach(step, { path, contentType: "image/png" });
    }

    await checkStep(bench.prepare.title, bench.tabs.prepare);
    await expect(next).toBeDisabled();
    await expect(next).toHaveAccessibleDescription(bench.prepare.needCaution);
    await expect(footer.getByText(bench.prepare.needCaution, { exact: true })).toBeInViewport({ ratio: 1 });
    await aboveFooter(caution);
    await expect(back).toHaveCSS("border-radius", await next.evaluate((el) => getComputedStyle(el).borderRadius));
    await screenshot("prepare");
    await caution.check();
    await expect(footer.getByText(bench.prepare.needCaution, { exact: true })).toHaveCount(0);
    await next.click();
    await checkStep(bench.tare.title, bench.tabs.tare, "0.00");
    await page.getByRole("button", { name: bench.pour.tare }).click();
    await next.click();
    await checkStep(bench.oil.title, bench.tabs.oil, oil);
    const oilFigure = page.getByText(bench.oil.target, { exact: true }).locator("xpath=following-sibling::p[1]");
    await expect(oilFigure).toHaveText(`${oil}${units.g}`);
    await expect(oilFigure).toHaveAttribute("dir", "ltr");
    if (isMobile && !width) await expect(oilFigure).toHaveCSS("font-size", "96px");
    const oilReading = page.getByLabel(bench.oil.actual);
    await aboveFooter(oilReading);
    await screenshot("oil");
    await expect(practice).toHaveAttribute("aria-expanded", "true");
    await expect(hold).toBeVisible();
    const meter = page.getByRole("meter");
    const liquid = meter.locator("[data-state]");
    const edge = meter.locator(".k-pour-edge");
    await oilReading.fill(String(Number(oil) / 2));
    await expect(liquid).toHaveAttribute("data-state", "under");
    await expect.poll(() => meter.evaluate(el => {
      const edge = el.querySelector(".k-pour-edge");
      const offset = new DOMMatrix(getComputedStyle(edge).transform).m41;
      return Math.round(offset / el.clientWidth * 100);
    })).toBe(locale === "ar" ? -50 : 50);
    await expect(edge).toHaveCSS("transition-duration", motion === "full" ? "0.15s" : "0s");
    await oilReading.fill(oil);
    await expect.poll(async () => Number(await meter.getAttribute("aria-valuenow"))).toBeCloseTo(Number(oil), 2);
    await expect(liquid).toHaveAttribute("data-state", "ok");
    await expect(liquid).toHaveCSS("transition-duration", motion === "full" ? "0.25s" : "0s");
    if (motion === "full") await expect(liquid).toHaveCSS("transition-property", "transform");
    await expect(meter.locator("[aria-live]")).toHaveCount(0);
    if (motion === "full") {
      await expect(edge).toHaveCSS("transition-duration", "0.25s");
      await meter.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await expect.poll(() => liquid.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBe(1);
      await screenshot("stable");
    }
    await practice.click();
    await expect(hold).toBeHidden();
    await oilReading.fill(oil);
    await next.click();
    await checkStep(bench.alcohol.title, bench.tabs.ethanol, ethanol);
    await expect(page.getByText(bench.alcohol.warning, { exact: true })).toBeInViewport();
    const alcoholReading = page.getByLabel(bench.alcohol.actual);
    await aboveFooter(alcoholReading);
    await expect(practice).toHaveAttribute("aria-expanded", "false");
    if (isMobile) await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize().width);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
    await screenshot("alcohol");

    await alcoholReading.fill(ethanol);
    await next.click();
    await checkStep(bench.mix.title, bench.tabs.mix);
    await next.click();
    await checkStep(bench.qc.title, bench.tabs.qc);
    await next.click();
    await checkStep(bench.label.title, bench.tabs.done);
    for (const [key, weight] of Object.entries({ oil, ethanol, total })) {
      await expect(page.locator(`[data-summary="${key}"] dd`)).toHaveText(`${weight} g`);
    }
    await expect(next).toBeDisabled();

    await page.getByRole("button", { name: bench.label.log, exact: true }).click();
    await expect(page.getByText(calc.loggedNo.replace("{no}", "001"), { exact: true })).toBeVisible();
    await page.getByRole("button", { name: bench.label.again, exact: true }).click();
    await caution.check();
    await next.click();
    await next.click();
    await expect(practice).toHaveAttribute("aria-expanded", "false");
    await page.reload();
    await expect(practice).toHaveAttribute("aria-expanded", "false");
    await practice.click();
    await expect(hold).toBeVisible();
  });
}
