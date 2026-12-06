import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn } from "./helpers.js";

// Stock history (0044, owner's go-ahead 2026-12-06): Inventory records what
// happened (bought, lost, weighed) through move_stock, and each oil's History
// lists its changes. Fake API; the database side is supabase/tests/move_stock.sql.
test.use({ serviceWorkers: "block" });

const AXE = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 1 };
const OIL = "11111111-1111-4111-8111-111111111111";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const fill = (s, vars) => Object.entries(vars).reduce((x, [k, v]) => x.replaceAll(`{${k}}`, String(v)), s);

async function app(page, locale, sent) {
  await page.addInitScript(() => localStorage.setItem("kyphira.renameNoticeDismissed", "1"));
  await signIn(page);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z", bench_tour_at: "2026-10-01T00:00:00Z" }]);
    return json(route, []);
  });
  let stock = 40;
  const moves = [{ id: "m0", kind: "batch", delta_g: -23.75, stock_after_g: 40, batch_id: null, created_at: "2026-12-01T10:00:00Z" }];
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === "/api/me") return json(route, PRO);
    if (url.pathname === "/api/inventory" && req.method() === "PATCH") {
      const body = req.postDataJSON();
      sent.push(body);
      const before = stock;
      stock = body.kind === "counted" ? body.grams : body.kind === "bought" ? stock + body.grams : Math.max(stock - body.grams, 0);
      moves.unshift({ id: `m${moves.length}`, kind: body.kind, delta_g: stock - before, stock_after_g: stock, batch_id: null, created_at: "2026-12-06T10:00:00Z" });
      return json(route, { item: { fragrance_id: OIL, stock_g: stock } });
    }
    if (url.pathname === "/api/inventory" && url.searchParams.get("history")) return json(route, { movements: moves });
    if (url.pathname === "/api/inventory") return json(route, { items: [{ fragrance_id: OIL, name: "Oud Nights", tier: "woody", stock_g: stock, low_threshold_g: 10 }] });
    return json(route, {});
  });
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  test(`${locale}: record a loss, see the stock and the oil's history`, async ({ page }) => {
    const sent = [];
    await app(page, locale, sent);
    await page.goto("/app/inventory");
    await expect(page.getByText("Oud Nights").first()).toBeVisible();

    await page.getByRole("combobox", { name: `${m.inventory.kindField} Oud Nights` }).selectOption("lost");
    const amount = page.getByRole("spinbutton", { name: `${m.inventory.amountField.lost} Oud Nights` });
    await amount.fill("3");
    await page.locator("[data-move-record]").click();
    await expect(page.getByText("37.00 g", { exact: true })).toBeVisible();
    await expect(amount).toHaveValue("");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ fragrance_id: OIL, kind: "lost", grams: 3 });
    expect(sent[0].move_id).toMatch(UUID);

    await page.locator("[data-stock-history] summary").click();
    const list = page.locator("[data-stock-history] li");
    await expect(list).toHaveCount(2);
    await expect(list.first()).toContainText(m.inventory.historyKinds.lost);
    await expect(list.first()).toContainText(fill(m.inventory.historyLine, { change: "−3.00", after: "37.00" }));
    await expect(list.nth(1)).toContainText(m.inventory.historyKinds.batch);

    // Weighed sets the stock; the open history follows.
    await page.getByRole("combobox", { name: `${m.inventory.kindField} Oud Nights` }).selectOption("counted");
    await page.getByRole("spinbutton", { name: `${m.inventory.amountField.counted} Oud Nights` }).fill("50");
    await page.locator("[data-move-record]").click();
    await expect(page.getByText("50.00 g", { exact: true })).toBeVisible();
    await expect(list).toHaveCount(3);
    await expect(list.first()).toContainText(fill(m.inventory.historyLine, { change: "+13.00", after: "50.00" }));

    const { violations } = await new AxeBuilder({ page }).include("main").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

test("adding nothing sends nothing", async ({ page }) => {
  const sent = [];
  await app(page, "en", sent);
  await page.goto("/app/inventory");
  await page.locator("[data-move-record]").click();
  await page.getByRole("spinbutton", { name: `${en.inventory.amountField.bought} Oud Nights` }).fill("0");
  await page.locator("[data-move-record]").click();
  expect(sent).toEqual([]);
});
