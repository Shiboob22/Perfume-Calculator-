import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import { USER, json, signIn } from "./helpers.js";

// The scale prints the exact result while the bottle pours and settles.
// Holding + keeps stepping. Reduced motion shows the final state at once.
test.use({ serviceWorkers: "block" });

async function fakeApi(page, locale = "en") {
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 100, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z" }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const p = new URL(route.request().url()).pathname;
    if (p === "/api/me") return json(route, { plan: "free", name: "Free", features: [], batchCap: 25, batchesUsed: 0 });
    if (p === "/api/batches") return json(route, { batches: [] });
    return json(route, {});
  });
}

const instrument = (page) => page.locator("#calc-readout [data-instrument]");
const receipt = (page, row) => instrument(page).locator(`[data-row="${row}"] [data-print]`);
const stable = (page) => instrument(page).locator("[data-stable]");

async function open(page, locale = "en") {
  await signIn(page);
  await fakeApi(page, locale);
  await page.goto("/bench?size=100&unit=ml&conc=25&family=woody");
  await expect(receipt(page, "oil")).toHaveText("23.25");
}

test("a change prints the exact weight and pours, then the scale reads Stable", async ({ page }) => {
  await open(page);
  await expect(stable(page)).toHaveAttribute("data-stable", "true");
  await expect(instrument(page).locator("[data-engrave]")).toHaveAttribute("data-engrave", "100 mL");
  // Record the transient states before the click so a busy browser can
  // settle before Playwright starts polling without missing the animation.
  await instrument(page).evaluate((element) => {
    const seen = { pouring: false, unstable: false };
    const observer = new MutationObserver((changes) => {
      for (const change of changes) {
        if (change.attributeName === "data-cap" && (change.oldValue === "up" || change.target.getAttribute("data-cap") === "up")) seen.pouring = true;
        if (change.attributeName === "data-stable" && (change.oldValue === "false" || change.target.getAttribute("data-stable") === "false")) seen.unstable = true;
      }
    });
    observer.observe(element, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["data-cap", "data-stable"] });
    window.benchMotionSeen = seen;
  });
  await page.getByRole("button", { name: en.calc.stepper.concMore }).click();
  await expect(receipt(page, "oil")).toHaveText("24.18");
  await expect(receipt(page, "oil")).toHaveCSS("animation-name", "k-receipt-print");
  await expect(receipt(page, "oil")).toHaveCSS("animation-timing-function", "steps(5)");
  // Settled on the new reading (100 mL at 26%, family density 0.93).
  await expect(stable(page)).toHaveAttribute("data-stable", "true");
  await expect(receipt(page, "oil")).toHaveText("24.18");
  await expect(instrument(page).locator("[data-cap]")).toHaveAttribute("data-cap", "down");
  await expect(page.locator("#calc-readout")).toContainText("24.18 g");
  expect(await page.evaluate(() => window.benchMotionSeen)).toEqual({ pouring: true, unstable: true });
});

test("holding + keeps stepping, and the bottle grows with the batch", async ({ page }) => {
  await open(page);
  const svg = instrument(page).locator("svg.kx-flacon");
  await expect(svg).toHaveAttribute("data-scale-k", "1.000");
  const more = page.getByRole("button", { name: /^Add 5 mL$/ });
  await more.hover();
  await page.mouse.down();
  await page.waitForTimeout(1200);
  await page.mouse.up();
  const size = Number(await page.getByRole("spinbutton", { name: en.calc.batchSize }).inputValue());
  expect(size).toBeGreaterThanOrEqual(130); // the first step, then one every 120 ms after 400 ms
  await expect(svg).toHaveAttribute("data-scale-k", Math.cbrt(size / 100).toFixed(3));
  await expect(instrument(page).locator("[data-engrave]")).toHaveAttribute("data-engrave", `${size} mL`);
  await expect(stable(page)).toHaveAttribute("data-stable", "true");
  const input = page.getByRole("spinbutton", { name: en.calc.batchSize });
  await more.press("Space");
  await expect(input).toHaveValue(String(size + 5));
  // Assistive technologies can activate the native button without a pointer event.
  await more.evaluate((button) => button.click());
  await expect(input).toHaveValue(String(size + 10));
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("everything jumps to its final state", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: en.calc.stepper.concMore }).click();
    // No frame in between: the reading, the mark and the cap are final at once.
    const seen = await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => {
      const box = document.querySelector("#calc-readout [data-instrument]");
      done({ oil: box.querySelector('[data-row="oil"] [data-print]').textContent, stable: box.querySelector("[data-stable]").dataset.stable, cap: box.querySelector("[data-cap]").dataset.cap });
    })));
    expect(seen).toEqual({ oil: "24.18", stable: "true", cap: "down" });
    await expect(receipt(page, "oil")).toHaveCSS("animation-name", "none");
    const transition = await instrument(page).locator("svg.kx-flacon").evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(transition).toBe("0s");
  });
});

test("the instrument is decoration: screen readers get the readout's text, and axe passes", async ({ page }) => {
  await open(page);
  await expect(instrument(page).locator("[data-flacon]")).toHaveAttribute("aria-hidden", "true");
  await expect(instrument(page).locator("[data-scale=rows]")).toHaveAttribute("aria-hidden", "true");
  const results = await new AxeBuilder({ page }).include("#calc-readout [data-instrument]").analyze();
  expect(results.violations).toEqual([]);
});

for (const locale of ["en", "ar"]) {
  test(`${locale}: rapid tier choices finish at the exact reading when motion stops`, async ({ page }, info) => {
    await page.addInitScript(lang => {
      localStorage.setItem("sh-locale", lang);
      Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8, configurable: true });
      localStorage.setItem("kyphira.flag.motion", "1");
      localStorage.setItem("kyphira.flag.roommotion", lang === "ar" ? "1" : "0");
    }, locale);
    await open(page, locale);
    const picker = page.locator(".k-tier-picker");
    const ring = picker.locator(".k-tier-indicator");
    const buttons = picker.getByRole("button");
    const aligned = () => picker.evaluate(el => {
      const active = el.querySelector('[aria-pressed="true"]').getBoundingClientRect();
      const border = el.querySelector(".k-tier-indicator").getBoundingClientRect();
      return Math.max(Math.abs(active.left - border.left), Math.abs(active.right - border.right)) < 1;
    });
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(ring).toBeVisible();
    await expect(picker).toHaveCSS("direction", locale === "ar" ? "rtl" : "ltr");
    if (locale === "ar") await expect(ring).not.toHaveAttribute("data-grid", "");
    await expect.poll(aligned).toBe(true);
    await buttons.nth(0).click();
    await buttons.nth(3).click();
    await buttons.nth(1).click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(receipt(page, "oil")).toHaveText("18.60");
    await expect(stable(page)).toHaveAttribute("data-stable", "true");
    await expect(instrument(page).locator("[data-cap]")).toHaveAttribute("data-cap", "down");
    await expect(instrument(page).locator("[data-stream]")).toHaveAttribute("opacity", "0");
    await expect(ring).toHaveAttribute("data-grid", "");
    await expect.poll(() => ring.evaluate(el => el.style.transform)).toBe("");
    await expect.poll(aligned).toBe(true);
    await buttons.nth(1).press(locale === "ar" ? "ArrowLeft" : "ArrowRight");
    await expect(buttons.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(receipt(page, "oil")).toHaveText("23.25");
    await expect(receipt(page, "oil")).toHaveCSS("animation-name", "none");
    await expect.poll(aligned).toBe(true);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await buttons.nth(3).click();
    await expect(receipt(page, "oil")).toHaveText("27.90");
    await expect(stable(page)).toHaveAttribute("data-stable", "true");
    await expect.poll(aligned).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await picker.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.screenshot({ path: info.outputPath(`bench-${locale}.png`) });
    await instrument(page).evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.screenshot({ path: info.outputPath(`receipt-${locale}.png`) });
  });
}
