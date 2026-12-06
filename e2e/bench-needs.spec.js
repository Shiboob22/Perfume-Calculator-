import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn } from "./helpers.js";

// "Needs you" on the Bench (V2 audit item 2, owner 2026-12-06): notes due and
// low stock join the Bench's row of short lines, only when they have something
// to say. Fake API, phone and desktop by the two projects.
test.use({ serviceWorkers: "block" });

const AXE = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const DAY = 86400000;
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 2 };
const FREE = { plan: "free", name: "Free", features: ["cards.download"], batchCap: 25, formulaCap: null, ingredientCap: 3, journalWindow: 3, trial: null, batchesUsed: 2 };

function batch(n, name, daysAgo) {
  const started = new Date(Date.now() - daysAgo * DAY - 3600000);
  return {
    id: `aaaaaaaa-aaaa-4aaa-8aaa-00000000000${n}`, user_id: USER.id, batch_no: n, fragrance_name: name, tier: "woody", concentration_pct: 20, amount: 50, unit: "ml",
    blend_date: localDate(started), created_at: started.toISOString(), remind: false,
    oil_g: 9.5, oil_ml: 10, ethanol_g: 32.4, ethanol_ml: 40, total_g: 41.9, total_ml: 50, basis: "volume", batch_checkins: [], shared_recipes: null,
  };
}
// Month 1 opened 3 days ago, Week 1 opened 2 days ago: both inside the badge's week.
const DUE = [batch(1, "Vetiver Cut", 33), batch(2, "Fig Leaf", 9)];
const STOCK = [
  { fragrance_id: "f1", name: "Oud Nights", tier: "woody", stock_g: 4, low_threshold_g: 10 },
  { fragrance_id: "f2", name: "Amber Room", tier: "oriental", stock_g: 80, low_threshold_g: 10 },
];

async function app(page, { locale = "en", plan = PRO, batches = DUE, stock = STOCK } = {}) {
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
    if (url.pathname === "/api/me") return json(route, plan);
    if (url.pathname === "/api/batches") return json(route, { batches });
    if (url.pathname === "/api/inventory") return json(route, { items: stock });
    return json(route, {});
  });
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  test(`${locale}: notes due and low stock sit in the Bench's row and lead to their rooms`, async ({ page }) => {
    await app(page, { locale });
    await page.goto(locale === "ar" ? "/ar/bench" : "/bench");
    const lines = page.locator("[data-bench-lines]");
    const notes = lines.locator("[data-bench-notes]");
    await expect(notes).toContainText(m.calc.needs.notes[locale === "ar" ? "two" : "other"].replace("{count}", "2"));
    const low = lines.locator("[data-bench-low]");
    await expect(low).toContainText("Oud Nights");
    await expect(low).not.toContainText("Amber Room");

    const { violations } = await new AxeBuilder({ page }).include("[data-bench-lines]").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);

    await low.click();
    await expect(page).toHaveURL(/\/app\/inventory/);
  });
}

test("the notes line opens the Journal", async ({ page }) => {
  await app(page);
  await page.goto("/bench");
  await page.locator("[data-bench-notes]").click();
  await expect(page).toHaveURL(/\/journal/);
});

test("nothing due, nothing low: no lines", async ({ page }) => {
  await app(page, { batches: [batch(1, "Vetiver Cut", 50)], stock: [STOCK[1]] });
  await page.goto("/bench");
  await expect(page.locator("[data-bench-lines]")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page.locator("[data-bench-notes], [data-bench-low]")).toHaveCount(0);
});

test("Free never asks for stock", async ({ page }) => {
  let asked = 0;
  await app(page, { plan: FREE });
  page.on("request", (r) => { if (new URL(r.url()).pathname === "/api/inventory") asked++; });
  await page.goto("/bench");
  await expect(page.locator("[data-bench-notes]")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page.locator("[data-bench-low]")).toHaveCount(0);
  expect(asked).toBe(0);
});
