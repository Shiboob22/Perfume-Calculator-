import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";

// Photo-led home (flag home2, Brief v2), step 1: the hero's H1, the live card
// and the Weigh and Pour chapters, whose targets follow the card's choice.
// Handbook: 100 mL at 25 % is 23.75 g oil and 60.75 g alcohol; 50 mL is half.

async function open(page, locale) {
  await page.addInitScript(() => {
    localStorage.setItem("kyphira.flag.home2", "1");
    localStorage.setItem("kyphira.ambientStopped", "1");
  });
  await page.goto(locale === "ar" ? "/ar" : "/");
  await expect(page.locator("[data-home2]")).toBeVisible();
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  test(`${locale}: one H1, two chapters, targets follow the card`, async ({ page }) => {
    await open(page, locale);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(m.site.home.v2.h1);
    await expect(page.locator("[data-chapter=weigh] h2")).toHaveText(m.site.home.v2.weigh.title);
    await expect(page.locator("[data-chapter=pour] h2")).toHaveText(m.site.home.v2.pour.title);
    const targets = page.locator("[data-target]");
    await expect(targets.nth(0)).toContainText("23.75");
    await expect(targets.nth(1)).toContainText("60.75");
    await page.locator("[data-home-bench] button", { hasText: /^50/ }).click();
    await expect(targets.nth(0)).toContainText("11.88");
    await expect(targets.nth(1)).toContainText("30.38");
  });

  test(`${locale}: no axe violations, no sideways scroll at 320 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await open(page, locale);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const { violations } = await new AxeBuilder({ page }).include("[data-home2]").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });
}

test("flag off: the current home stays", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kyphira.ambientStopped", "1"));
  await page.goto("/");
  await expect(page.locator("[data-home2]")).toHaveCount(0);
});
