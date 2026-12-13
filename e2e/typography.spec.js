import { test, expect } from "@playwright/test";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn } from "./helpers.js";

// The figures face (Courier Prime) is for numbers, units and receipt lines;
// words read in the body face. Two guards, from the screen-by-screen pass:
// no Courier on text that holds no figure, and one link shape for the rows of
// actions under a batch (the Journal's record and Batch history).
test.use({ serviceWorkers: "block" });

const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 1 };
const msgs = { en, ar };
const OILS = [
  { fragrance_id: "f1", name: "Oud Nights", tier: "woody", stock_g: 40, low_threshold_g: 10 },
  { fragrance_id: "f2", name: "Neroli Bay", tier: "fresh", stock_g: 5, low_threshold_g: 10 },
];

const at = new Date(Date.now() - 8 * 86400000);
const BATCH = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000001", user_id: USER.id, batch_no: 1, fragrance_name: "Oud Nights", tier: "woody",
  concentration_pct: 25, amount: 100, unit: "ml", blend_date: at.toISOString().slice(0, 10), created_at: at.toISOString(),
  remind: false, total_ml: 100, basis: "volume", oil_g: 23.75, ethanol_g: 60.75, total_g: 84.5, lot: "L-24", oil_type: "Oriental",
  blended_by: "Hisham", batch_checkins: [], shared_recipes: null,
};

async function app(page, { locale = "en" } = {}) {
  await page.addInitScript(() => localStorage.setItem("kyphira.renameNoticeDismissed", "1"));
  await signIn(page);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z", bench_tour_at: "2026-10-01T00:00:00Z" }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/me") return json(route, PRO);
    if (url.pathname === "/api/batches") return json(route, { batches: [BATCH] });
    if (url.pathname === "/api/checkins") return json(route, { patterns: {}, locked: false });
    if (url.pathname === "/api/inventory") return json(route, { items: OILS });
    return json(route, {});
  });
}

// Every leaf element drawn in the figures face, with its text and where it sits.
const courierLeaves = (page) => page.evaluate(() => {
  const where = (el) => {
    const parts = [];
    let n = el;
    for (let i = 0; i < 4 && n; i += 1) {
      const cls = typeof n.className === "string" && n.className.trim() ? `.${n.className.trim().split(/\s+/).join(".")}` : "";
      parts.push(`${n.tagName.toLowerCase()}${cls}`);
      n = n.parentElement;
    }
    return parts.join(" < ");
  };
  const out = [];
  for (const el of document.querySelectorAll("#root *")) {
    if (el.children.length) continue;
    const text = (el.textContent || "").trim();
    if (!text) continue;
    if (!/Courier/i.test(getComputedStyle(el).fontFamily)) continue;
    // Units, symbols and currency codes belong in the figures face; a word does not.
    const figure = /\d/.test(text) || /\s/.test(text) === false && text.length <= 3 || /^[A-Z]{3}$/.test(text);
    out.push({ text, figure, at: where(el) });
  }
  return out;
});

for (const locale of ["en", "ar"]) {
  const m = msgs[locale];

  test(`${locale}: the figures face never sets a line without a figure`, async ({ page }) => {
    await app(page, { locale });
    for (const path of ["/journal", "/bench/journal", "/app/inventory", "/salon", "/bench"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const leaves = await courierLeaves(page);
      expect(leaves.length, `${path} draws figures in Courier`).toBeGreaterThan(0);
      const words = leaves.filter((x) => !x.figure).map((x) => `${x.text} @ ${x.at}`);
      expect(words, `${path}: words in the figures face`).toEqual([]);
    }
  });

  test(`${locale}: the Journal record and Batch history give their actions one link shape`, async ({ page }) => {
    await app(page, { locale });
    const shape = async (locator) => locator.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        family: /Courier/i.test(s.fontFamily) ? "figures" : "body",
        underline: s.textDecorationLine.includes("underline"),
        offset: s.textUnderlineOffset,
        minHeight: s.minHeight,
      };
    });

    await page.goto("/journal");
    const a = await shape(page.getByText(m.batches.again, { exact: true }).first());

    await page.goto("/bench/journal");
    const b = await shape(page.getByText(m.batches.again, { exact: true }).first());

    expect(a).toEqual(b);
    expect(a.family).toBe("body");
    expect(a.underline).toBe(true);
    expect(a.minHeight).toBe("44px");
  });
}
