import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn } from "./helpers.js";

// Sensory fields on Journal notes (0050, owner 2026-12-07): "More detail"
// under the note opens opening, heart, dry-down, projection, sillage and
// longevity above Save. Free; phone and desktop by project.
test.use({ serviceWorkers: "block" });

const AXE = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const DAY = 86400000;
const BID = "aaaaaaaa-aaaa-4aaa-8aaa-000000000008";
const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 1 };

function batch() {
  const at = new Date(Date.now() - 40 * DAY - 3600000);
  const note = (i, day, extra) => ({ id: `${BID}-${i}`, day, scheduled_day: day, note: "x", rating: 3, tags: [], skipped: false, created_at: at.toISOString(), ...extra });
  return {
    id: BID, user_id: USER.id, batch_no: 8, fragrance_name: "Oud Nights", tier: "woody", concentration_pct: 25, amount: 50, unit: "ml",
    blend_date: at.toISOString().slice(0, 10), created_at: at.toISOString(), remind: false, total_ml: 50, basis: "volume", shared_recipes: null,
    batch_checkins: [note(0, 0, { opening: "Bright bergamot", projection: "strong" }), note(1, 7, {})],
  };
}

async function open(page, locale) {
  const sent = [];
  await signIn(page);
  await page.addInitScript(() => { try { localStorage.setItem("kyphira.renameNoticeDismissed", "1"); } catch { /* blocked */ } });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 100, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z" }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (p === "/api/me") return json(route, PRO);
    if (p === "/api/batches") return json(route, { batches: [batch()] });
    if (p === "/api/checkins" && req.method() === "POST") {
      const body = req.postDataJSON();
      sent.push(body);
      return json(route, { checkin: { ...body, created_at: new Date().toISOString() } });
    }
    return json(route, { patterns: {}, locked: false });
  });
  await page.goto(`${locale === "ar" ? "/ar" : ""}/journal?batch=${BID}`);
  await expect(page.locator("[data-note-block]")).toBeVisible();
  return sent;
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  const s = m.journal.page.sensory;
  test(`${locale}: More detail records opening, projection and longevity with the note`, async ({ page }, info) => {
    const sent = await open(page, locale);
    const block = page.locator("[data-note-block]");
    const save = block.getByRole("button", { name: m.journal.page.save, exact: true });
    await expect(block.locator("[data-sensory]")).toHaveCount(0);
    const toggle = block.getByRole("button", { name: s.more, exact: true });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(block.getByRole("button", { name: s.less, exact: true })).toHaveAttribute("aria-expanded", "true");
    await block.getByLabel(s.opening, { exact: true }).fill("Smoky oud, a little sharp");
    await block.getByRole("group", { name: s.projection, exact: true }).getByRole("button", { name: s.strength.moderate }).click();
    await block.getByRole("group", { name: s.longevity, exact: true }).getByRole("button", { name: m.buyer.lasts.h4to8 }).click();
    // Fields open above Save.
    expect(await block.locator("[data-sensory]").evaluate((el, b) => Boolean(el.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING), await save.elementHandle())).toBe(true);
    const axe = await new AxeBuilder({ page }).include("[data-note-block]").withTags(AXE).analyze();
    expect(axe.violations).toEqual([]);
    await save.click();
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ opening: "Smoky oud, a little sharp", heart: null, drydown: null, projection: "moderate", sillage: null, longevity: "h4to8" });
    if (info.project.name === "phone") {
      // No horizontal scroll with the fields open.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });

  test(`${locale}: Compare notes shows a note's sensory fields`, async ({ page }) => {
    await open(page, locale);
    await page.locator("[data-note-block]").getByRole("button", { name: m.journal.page.compare, exact: true }).click();
    const d1 = page.locator('[data-compare="d1"]');
    await expect(d1.locator('[data-sense-line="opening"]')).toHaveText(`${s.opening}: Bright bergamot`);
    await expect(d1.locator('[data-sense-line="projection"]')).toHaveText(`${s.projection}: ${s.strength.strong}`);
  });
}
