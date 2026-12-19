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
  test(`${locale}: the hero and recipe links fit below the header at 1440 × 900`, async ({ page }, info) => {
    test.skip(info.project.name === "phone", "desktop layout");
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, locale);
    await page.evaluate(() => document.fonts.ready);
    const hero = page.locator(".k2-hero");
    for (const name of [m.site.home.ctaApp, m.site.home.ctaGuides, m.site.home.bench.open]) {
      await expect(hero.getByRole("link", { name, exact: true })).toBeInViewport({ ratio: 1 });
    }
  });

  test(`${locale}: one H1, two chapters, targets follow the card`, async ({ page }) => {
    await open(page, locale);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(m.site.home.v2.h1);
    await expect(page.locator("[data-chapter=weigh] h2")).toHaveText(m.site.home.v2.weigh.title);
    await expect(page.locator("[data-chapter=pour] h2")).toHaveText(m.site.home.v2.pour.title);
    const targets = page.locator("[data-target]");
    const path = locale === "ar" ? "/ar/bench" : "/bench";
    const hero = page.locator(".k2-hero").getByRole("link", { name: m.site.home.ctaApp, exact: true });
    await expect(hero).toHaveAttribute("href", path + "?ref=home");
    await expect(targets.nth(0)).toContainText("23.75");
    await expect(targets.nth(1)).toContainText("60.75");
    await page.locator("[data-home-bench] button", { hasText: /^50/ }).click();
    await expect(targets.nth(0)).toContainText("11.88");
    await expect(targets.nth(1)).toContainText("30.38");
    await page.locator("[data-home-bench] button", { hasText: /^30 Extrait/ }).click();
    const href = path + "?size=50&unit=ml&conc=30&ref=home";
    await expect(hero).toHaveAttribute("href", href);
    await expect(page.locator("[data-closing] a")).toHaveAttribute("href", href);
    await expect(page.locator("[data-home-bench] a")).toHaveAttribute("href", href);
    await hero.click();
    await expect(page.locator("[data-room-preview-summary=bench]")).toContainText("50 mL · 30%");
    const example = page.locator("[data-room-preview=bench]");
    await expect(example).toContainText("50 mL · 30%");
    await expect(example).toContainText("42.60 g");
    await expect(example).toContainText(m.auth.gate.homeDensity);
    await expect(page.getByLabel(m.auth.emailLabel)).toBeVisible();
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

// Step 2: "Then you wait." Every mark's text is in the list; the card follows
// the scroll only on wide screens with full motion, else it rests at Month 3.
test.describe("ninety days", () => {
  const MARKS = ["d1", "w1", "w2", "m1", "m3"];

  for (const [locale, m] of [["en", en], ["ar", ar]]) {
    test(`${locale}: five marks with their notes`, async ({ page }) => {
      await open(page, locale);
      const items = page.locator("[data-days] [data-mark]");
      await expect(items).toHaveCount(5);
      for (const [i, k] of MARKS.entries()) {
        await expect(items.nth(i)).toContainText(m.journal.page.milestones[k]);
        await expect(items.nth(i)).toContainText(m.site.compounding.days.notes[k]);
      }
    });
  }

  test("wide screen: the card follows the mark in the middle of the screen", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, "en");
    const center = (i) => page.evaluate((n) => {
      const r = document.querySelector(`[data-mark="${n}"]`).getBoundingClientRect();
      scrollBy(0, r.top + r.height / 2 - innerHeight / 2);
    }, i);
    await center(1);
    await expect(page.locator("[data-state]")).toHaveText(en.site.home.v2.days.resting);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("[data-state]")).toHaveText(en.site.home.v2.days.ready);
    await expect(page.locator(".k2-fill")).toHaveCSS("transition-duration", "0s");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.locator("[data-state]")).toHaveText(en.site.home.v2.days.resting);
    await center(4);
    await expect(page.locator("[data-state]")).toHaveText(en.site.home.v2.days.ready);
    await expect(page.locator("[data-peak]")).toHaveCount(1);
  });

  test("reduced motion: the card rests at Month 3, ready, the peak ringed", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, "en");
    await page.locator("[data-mark='1']").scrollIntoViewIfNeeded();
    await expect(page.locator("[data-state]")).toHaveText(en.site.home.v2.days.ready);
    await expect(page.locator("[data-peak]")).toHaveCount(1);
  });
});

// Step 3: the rooms as one row of photo tiles, and the sellers band.
test.describe("rooms strip and sellers", () => {
  for (const [locale, m] of [["en", en], ["ar", ar]]) {
    test(`${locale}: the strip scrolls with its buttons; the sellers band links to Pricing`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addInitScript(() => { for (const n of ["wardrobe", "atlas", "salon", "nose"]) localStorage.setItem(`kyphira.flag.${n}`, "1"); });
      await open(page, locale);
      const ul = page.locator("#rooms ul.k-rooms-strip");
      await expect(ul.locator("li")).toHaveCount(7);
      const before = await ul.evaluate((el) => el.scrollLeft);
      await page.getByRole("button", { name: m.site.home.v2.rooms.next }).click();
      await expect.poll(() => ul.evaluate((el) => Math.abs(el.scrollLeft))).toBeGreaterThan(Math.abs(before) + 100);
      const sell = page.locator("[data-sell]");
      await expect(sell.getByRole("heading", { level: 2 })).toHaveText(m.site.home.v2.sell.title);
      await expect(sell.locator("li")).toHaveCount(3);
      const href = await sell.getByRole("link", { name: m.site.home.v2.sell.link }).getAttribute("href");
      expect(href).toBe(locale === "ar" ? "/ar/pricing" : "/pricing");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    });
  }
});

// Step 4: plans, the kyphi band with the chant on Listen only, the photo close.
test.describe("plans, kyphi and close", () => {
  test("the plan cards, the kyphi band, and a close with Open the Bench", async ({ page }) => {
    await open(page, "en");
    await expect(page.locator("#k2-plans")).toContainText(en.site.pricing.titleEm);
    await expect(page.locator("[data-plans] table")).toHaveCount(0); // the cards only; Pricing keeps the comparison
    await expect(page.locator("[data-kyphi] h2")).toHaveText(en.site.home.kyphi.title);
    await expect(page.locator("[data-closing] h2")).toHaveText(en.site.home.closing.title);
    await expect(page.locator("[data-closing]").getByRole("link", { name: en.site.home.ctaApp })).toHaveAttribute("href", "/bench?ref=home");
  });

  test("the chant waits for Listen: a press anywhere else starts nothing", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("kyphira.flag.home2", "1");
      window.__acs = 0;
      const AC = window.AudioContext;
      window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__acs++; } };
    });
    await page.goto("/");
    const listen = page.locator("[data-kyphi] [data-ambient]");
    await expect(listen).toHaveText(en.site.ambient.listen);
    await page.locator("h1").click();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => window.__acs)).toBe(0);
    await expect(listen).toHaveAttribute("aria-pressed", "false");
  });
});
