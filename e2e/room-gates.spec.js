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

async function open(page, locale, m, path) {
  await page.addInitScript(({ loc, flags }) => {
    if (loc) localStorage.setItem("sh-locale", loc);
    for (const n of flags) localStorage.setItem(`kyphira.flag.${n}`, "1");
  }, { loc: locale === "ar" ? "ar" : null, flags: FLAGS });
  await page.goto(path);
  await expect(page.getByRole("heading", { name: m.auth.heading })).toBeVisible();
}

for (const [locale, m, other] of [["en", en, ar], ["ar", ar, en]]) {
  for (const room of ROOMS) {
    test(`${locale}: the ${room.id} gate names the room and shows its labelled example`, async ({ page }) => {
      await open(page, locale, m, room.path);
      const copy = m.site.compounding.rooms[room.id];
      const gate = page.locator(`[data-room-gate="${room.id}"]`);
      await expect(gate).toBeVisible();
      await expect(gate).toContainText(copy.name);
      await expect(gate).toContainText(other.site.compounding.rooms[room.id].name);
      await expect(gate).toContainText(copy.line);

      const preview = page.locator(`[data-room-preview="${room.id}"]`);
      await expect(preview).toBeVisible();
      await expect(preview.locator("[data-example]")).toHaveText(m.auth.gate.example);

      if (room.id === "journal") {
        await expect(preview).toContainText(m.journal.page.progress.replace("{n}", "14"));
        for (const label of m.auth.gate.milestones) await expect(preview).toContainText(label);
      }
      if (room.id === "nose") {
        await expect(preview).toContainText(m.auth.gate.noseQuery);
        await expect(preview.getByText(m.auth.gate.matches, { exact: true })).toHaveCount(2);
      }
      if (room.id === "atlas" || room.id === "nose") {
        await expect(preview.getByText(m.auth.gate.namesHidden)).toBeAttached();
      }
      if (room.id === "salon") {
        await expect(preview).toContainText(copy.pill);
      }
      if (room.id === "bench") {
        await expect(preview).toContainText(m.site.home.exampleLabel);
      }

      await expect(page.getByLabel(m.auth.emailLabel)).toBeVisible();
      await expect(page.getByRole("button", { name: m.auth.sendLink })).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
    });
  }

  test(`${locale}: a roomless app address keeps the generic gate, with no room preview`, async ({ page }) => {
    await open(page, locale, m, "/app");
    await expect(page.locator("[data-room-gate]")).toHaveCount(0);
    await expect(page.locator("[data-room-preview]")).toHaveCount(0);
    await expect(page.getByLabel(m.auth.emailLabel)).toBeVisible();
  });
}
