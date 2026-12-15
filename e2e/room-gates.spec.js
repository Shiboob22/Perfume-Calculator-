import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";

// Web enhancements, phase 4 (audit 03): a signed-out visitor who follows a
// link into a room sees that room named in both languages, its one-line copy
// and a labelled example preview — not the generic card. The flagged rooms
// are switched on for this device so the test does not depend on the
// build's flags. Phone and desktop come from the config's projects.

const ROOMS = [
  { tab: "calculator", id: "bench", path: "/bench" },
  { tab: "journal", id: "journal", path: "/journal" },
  { tab: "wardrobe", id: "wardrobe", path: "/wardrobe" },
  { tab: "atlas", id: "atlas", path: "/atlas" },
  { tab: "nose", id: "nose", path: "/nose" },
  { tab: "salon", id: "salon", path: "/salon" },
];
const FLAGS = ["wardrobe", "atlas", "salon", "nose"];
// The app shell checks freshness and warms the catalog on every route.
const SHELL_REQUESTS = new Set(["/version.json", "/api/search?popular=1", "/api/search?warm=1", "/api/similar?warm=1"]);

async function open(page, locale, m, path) {
  await page.addInitScript(({ loc, flags }) => {
    if (loc) localStorage.setItem("sh-locale", loc);
    for (const n of flags) localStorage.setItem(`kyphira.flag.${n}`, "1");
  }, { loc: locale === "ar" ? "ar" : null, flags: FLAGS });
  await page.goto(path);
  await expect(page.getByLabel(m.auth.emailLabel)).toBeVisible();
}

for (const [locale, m, other] of [["en", en, ar], ["ar", ar, en]]) {
  for (const room of ROOMS) {
    test(`${locale}: the ${room.id} gate names the room and shows its labelled example`, async ({ page, isMobile }, info) => {
      const requests = [];
      page.on("request", (request) => {
        const { pathname, search } = new URL(request.url());
        if (["fetch", "xhr"].includes(request.resourceType()) && !pathname.startsWith("/_vercel/") && !SHELL_REQUESTS.has(pathname + search)) {
          requests.push(request.url());
        }
      });
      const names = { name: "Sample Perfume", bottle: "Sample Bottle", house: "Sample House" };
      await open(page, locale, m, `${room.path}?${new URLSearchParams(names)}`);
      const copy = m.site.compounding.rooms[room.id];
      const gate = page.locator(`[data-room-gate="${room.id}"]`);
      await expect(gate).toBeVisible();
      await expect(gate.getByRole("heading", { level: 1, name: copy.name, exact: true })).toBeVisible();
      await expect(gate).toContainText(other.site.compounding.rooms[room.id].name);
      await expect(gate).toContainText(copy.line);
      await expect(page.getByText(`${m.auth.heading} ${m.auth.lead}`, { exact: true })).toBeVisible();

      const summary = gate.locator("[data-room-preview-summary]");
      if (isMobile) {
        await expect(summary).toBeInViewport({ ratio: 1 });
        await expect(summary.locator("[data-example]")).toHaveText(m.auth.gate.example);
        await expect(summary.locator("span").last()).not.toBeEmpty();
        const viewport = page.viewportSize();
        await page.setViewportSize({ width: 320, height: viewport.height });
        await expect(summary).toBeInViewport({ ratio: 1 });
        const [badge, value] = await summary.locator(":scope > span").evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect().top));
        expect(Math.abs(badge - value)).toBeLessThan(8);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
        await page.setViewportSize(viewport);
      } else {
        await expect(summary).toBeHidden();
      }

      const preview = page.locator(`[data-room-preview="${room.id}"]`);
      await expect(preview).toBeVisible();
      await expect(preview.locator("[data-example]")).toHaveText(m.auth.gate.example);
      for (const name of Object.values(names)) await expect(preview).not.toContainText(name);
      await expect(preview.getByRole("link")).toHaveCount(0);

      if (room.id === "journal") {
        await expect(preview).toContainText(m.journal.page.progress.replace("{n}", "14"));
        const milestones = preview.getByRole("listitem");
        await expect(milestones).toHaveText(m.auth.gate.milestones);
        const positions = await milestones.evaluateAll((items) => items.map((item) => {
          const marker = item.querySelector("[data-gate-day]").getBoundingClientRect();
          const label = item.lastElementChild.getBoundingClientRect();
          return { marker: marker.x + marker.width / 2, label: label.x + label.width / 2, width: marker.width };
        }));
        for (const [i, point] of positions.entries()) {
          expect(Math.abs(point.label - point.marker)).toBeLessThan(1);
          if (i) expect(Math.abs(point.marker - positions[i - 1].marker)).toBeGreaterThan(point.width);
        }
      }
      if (room.id === "nose") {
        await expect(preview).toContainText(m.auth.gate.noseQuery);
      }
      if (room.id === "atlas" || room.id === "nose") {
        await expect(preview.getByText(m.auth.gate.namesHidden)).toBeAttached();
        await expect(preview.getByText(m.auth.gate.matches, { exact: true })).toHaveCount(1);
        const bars = preview.locator("[data-example-accord]");
        await expect(bars).toHaveCount(3);
        await expect(preview.locator('[data-example-accord="matched"]')).toHaveCount(2);
        const fills = await bars.evaluateAll((elements) => elements.map((el) => getComputedStyle(el).backgroundColor));
        expect(fills[0]).toBe(fills[1]);
        expect(fills[0]).not.toBe(fills[2]);
      }
      if (room.id === "salon") {
        await expect(preview).toContainText(copy.pill);
        await expect(preview).toContainText(m.auth.gate.recipe);
        await expect(preview).toContainText(m.auth.gate.recipeRest);
      }
      if (room.id === "bench") {
        await expect(preview).toContainText(m.site.home.exampleLabel);
      }

      await expect(page.getByLabel(m.auth.emailLabel)).toBeVisible();
      await expect(page.getByRole("button", { name: m.auth.sendLink })).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
      expect(requests).toEqual([]);
      await page.evaluate(() => document.fonts.ready);
      const screenshot = info.outputPath(`${room.id}-${locale}.png`);
      await page.screenshot({ path: screenshot, fullPage: true });
      await info.attach(`${room.id} gate`, { path: screenshot, contentType: "image/png" });
    });
  }

  test(`${locale}: a roomless app address keeps the generic gate, with no room preview`, async ({ page }) => {
    await open(page, locale, m, "/app");
    await expect(page.getByRole("heading", { level: 1, name: m.auth.heading, exact: true })).toBeVisible();
    await expect(page.locator("[data-room-gate]")).toHaveCount(0);
    await expect(page.locator("[data-room-preview]")).toHaveCount(0);
    await expect(page.getByLabel(m.auth.emailLabel)).toBeVisible();
  });
}
