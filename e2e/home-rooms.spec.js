import { openPublicMenu } from "./helpers.js";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";

// Web enhancements, phase 3: the home page's seven rooms (#rooms), the trust
// strip, "Free to start." and the closing line, on the plain home and in the
// scroll scene (?flag=compounding). The four flagged rooms are switched on for
// this device so the test does not depend on the build's flags.

const ROOMS = ["bench", "journal", "wardrobe", "library", "atlas", "nose", "salon"];
const FLAGS = ["wardrobe", "atlas", "salon", "nose"];
const GROUP = { bench: "make", journal: "make", wardrobe: "wear", library: "know", atlas: "know", nose: "know", salon: "share" };

async function open(page, locale, scene) {
  const flags = scene ? [...FLAGS, "compounding"] : FLAGS;
  await page.addInitScript((names) => {
    for (const n of names) localStorage.setItem(`kyphira.flag.${n}`, "1");
    localStorage.setItem("kyphira.ambientStopped", "1");
  }, flags);
  await page.goto(locale === "ar" ? "/ar" : "/");
  await expect(page.locator("#rooms li")).toHaveCount(ROOMS.length);
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  for (const scene of [false, true]) {
    const name = `${locale} ${scene ? "scroll scene" : "plain home"}`;

    test(`${name}: seven rooms in order, each a link that resolves, both names, the Salon's pill`, async ({ page }) => {
      await open(page, locale, scene);
      const tiles = page.locator("#rooms li");
      expect(await tiles.evaluateAll((els) => els.map((el) => el.dataset.room))).toEqual(ROOMS);
      const other = locale === "ar" ? en : ar;
      for (const id of ROOMS) {
        const link = page.locator(`#rooms [data-room="${id}"]`).getByRole("link");
        await expect(link).toContainText(m.site.compounding.rooms[id].name);
        await expect(link).toContainText(other.site.compounding.rooms[id].name);
        await expect(link).toContainText(m.site.compounding.rooms.groups[GROUP[id]]);
        const href = await link.getAttribute("href");
        expect((await page.request.get(href)).status(), href).toBe(200);
      }
      await expect(page.locator('[data-room="salon"]')).toContainText(m.site.compounding.rooms.salon.pill);
      await expect(page.locator(".k-room-pill")).toHaveCount(1);
    });

    test(`${name}: trust strip, "Free to start." by the hero button, the closing line`, async ({ page }) => {
      await open(page, locale, scene);
      await expect(page.locator(".k-trust li")).toHaveText(m.site.home.trust);
      // Hero, handoff (scene) or closing band (plain): the line sits beside a primary button.
      const free = page.locator("[data-free]");
      await expect(free).toHaveCount(2);
      for (const el of await free.all()) {
        await expect(el).toHaveText(m.site.home.free);
        await expect(el.locator("xpath=..").locator(".kx-primary")).toHaveCount(1);
      }
      const closing = page.getByRole("heading", { level: 2, name: m.site.home.closing.title });
      await expect(closing).toHaveCount(1);
      // The repeat of the hero ("From scale to shelf") is gone.
      await expect(page.getByRole("heading", { name: m.site.home.principlesLabel })).toHaveCount(0);
      // The bench card names its strengths and their evidence label.
      await expect(page.locator("[data-home-bench] [data-evidence]")).toHaveText(m.site.home.bench.evidence);
    });

    test(`${name}: axe on the rooms, the strip and the closing line; no sideways scroll at 320 px`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await open(page, locale, scene);
      const axe = new AxeBuilder({ page }).include("#rooms").include(".k-trust").include("[data-home-bench]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]);
      if (!scene) axe.include("[data-closing]");
      const { violations } = await axe.analyze();
      expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
  }
}

test("the header's All seven rooms link lands on #rooms", async ({ page }) => {
  await open(page, "en", false);
  await page.goto("/");
  await openPublicMenu(page);
  await page.locator('a[href$="#rooms"]').filter({ hasText: en.site.nav.rooms }).first().click();
  await expect(page).toHaveURL(/#rooms$/);
  await expect(page.locator("#rooms")).toBeInViewport();
});
