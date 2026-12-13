import { test, expect } from "@playwright/test";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn } from "./helpers.js";

// A bottle label is a fixed millimetre box with overflow hidden, and
// `typeSizes` (src/lib/labels.js) fits the rows for a 1.35 leading. The Arabic
// body leading (1.7, --k-body-leading) used to win on `dd` inside RTL and set
// every row 1.26× taller, so the last row — the total weight — was cut off the
// label, in the preview and on the printed sheet.
test.use({ serviceWorkers: "block" });

const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 1 };

const BATCH = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000005",
  user_id: USER.id, batch_no: 5, fragrance_name: "Amber Room", tier: "oriental",
  concentration_pct: 20, amount: 50, unit: "ml", blend_date: "2026-12-10", created_at: "2026-12-10T10:00:00Z",
  remind: false, oil_g: 9.5, oil_ml: 10, ethanol_g: 32.4, ethanol_ml: 40, total_g: 41.9, total_ml: 50,
  basis: "volume", batch_checkins: [], shared_recipes: null,
};

async function open(page, locale) {
  await page.addInitScript(() => localStorage.setItem("kyphira.renameNoticeDismissed", "1"));
  await signIn(page);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z", bench_tour_at: "2026-10-01T00:00:00Z", sells: false, currency: "EGP" }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/me") return json(route, PRO);
    if (url.pathname === "/api/batches") return json(route, { batches: [BATCH] });
    return json(route, {});
  });
  await page.goto(`/app/labels?batch=${BATCH.id}`);
  await page.locator(".print-label").first().waitFor({ state: "visible" });
  await page.evaluate(() => document.fonts.ready);
}

// The preview and the printed sheet are the same box: measure it in print
// media, where the page's screen-only chrome steps out of the way.
async function fit(page) {
  await page.emulateMedia({ media: "print" });
  const out = await page.evaluate(() => {
    const box = document.querySelector(".print-label");
    const rows = [...box.querySelectorAll(".print-label-row")];
    const dd = box.querySelector(".print-label-row dd");
    const cs = getComputedStyle(dd);
    return {
      rows: rows.length,
      // The box clips (overflow hidden): content taller than the box is cut.
      spilled: box.scrollHeight - box.clientHeight,
      // The rows' own leading, as a multiple of their type size.
      ratio: +(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2),
    };
  });
  await page.emulateMedia({ media: "screen" });
  return out;
}

const PRESETS = [[0, "50mm"], [1, "70mm"], [2, "90mm"], [4, "60mm"]];

for (const locale of ["en", "ar"]) {
  test(`labels ${locale}: every preset keeps its last row inside the label`, async ({ page }) => {
    await open(page, locale);
    const all = await page.locator("fieldset button[aria-pressed]").all();
    // Sizes in LABEL_SIZES order (small, medium, large, D30 roll) then custom;
    // the roll has no dt/dd rows, so it is measured by its own lines elsewhere.
    for (const [i, width] of PRESETS) {
      const label = (await all[i].innerText()).trim();
      await all[i].click();
      // The box sets its millimetre size inline: wait for that, not a timer.
      await expect.poll(() => page.evaluate(() => document.querySelector(".print-label")?.style.width)).toBe(width);
      const m = await fit(page);
      expect(m.ratio, `rows on ${label} keep the label leading`).toBeCloseTo(1.35, 1);
      expect(m.spilled, `rows on ${label} stay inside`).toBeLessThanOrEqual(1);
      expect(m.rows).toBe(6);
    }
  });
}
