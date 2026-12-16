import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn, unfold } from "./helpers.js";

// Easy pricing and ethanol types (0051, owner-approved 2026-12-15): a price
// typed once at the moment of buying fills the Bench and the Journal.
// Fake API (the database side is supabase/tests/ethanol_types.sql): oils,
// supplies, the ethanol types table and the batch all live in this closure.
test.use({ serviceWorkers: "block" });

const AXE = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 1 };
const FREE = { plan: "free", name: "Free", features: ["cards.download"], batchCap: 25, formulaCap: null, ingredientCap: 3, journalWindow: 3, trial: null, batchesUsed: 1 };
const OIL = "11111111-1111-4111-8111-111111111111";
const BATCH_ID = "bbbbbbbb-bbbb-4bbb-8bbb-000000000002";
const DAY = 86400000;
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fill = (s, vars) => Object.entries(vars).reduce((x, [k, v]) => x.replaceAll(`{${k}}`, String(v)), s);
const fmtDay = (locale, iso) => new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

async function app(page, locale, { plan = PRO, supplies = [], batch = null, notePrice = null, noteAt = "2026-12-10T10:00:00Z", types = [] } = {}) {
  const sent = { stockMoves: [], supplyMoves: [], edits: [], logs: [] };
  const state = { stock: 40, notePrice, noteAt, types: types.map((x) => ({ ...x })), supplyList: supplies.map((s) => ({ ...s })), moves: [] };
  await page.addInitScript(() => localStorage.setItem("kyphira.renameNoticeDismissed", "1"));
  await signIn(page);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.includes("/auth/v1/user")) return json(route, USER);
    if (url.pathname.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z", bench_tour_at: "2026-10-01T00:00:00Z" }]);
    if (url.pathname.endsWith("/ethanol_types")) {
      if (req.method() === "GET") {
        const sorted = [...state.types].sort((x, y) =>
          (y.last_used_at || "").localeCompare(x.last_used_at || "") || String(y.created_at).localeCompare(String(x.created_at)));
        return json(route, sorted);
      }
      const body = req.postDataJSON() || {};
      if (req.method() === "POST") {
        const name = String(body.name || "").trim();
        if (state.types.some((x) => x.name.toLowerCase() === name.toLowerCase())) return json(route, { code: "23505", message: "duplicate key" }, 409);
        const row = { id: crypto.randomUUID(), name, price_per_l: body.price_per_l ?? null, last_used_at: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        state.types.push(row);
        return json(route, row, 201);
      }
      const id = String(url.searchParams.get("id") || "").replace("eq.", "");
      if (req.method() === "DELETE") { state.types = state.types.filter((x) => x.id !== id); return route.fulfill({ status: 204 }); }
      const row = state.types.find((x) => x.id === id);
      if (row) Object.assign(row, body, { updated_at: new Date().toISOString() });
      return json(route, row || {});
    }
    if (url.pathname.endsWith("/fragrances")) {
      const oil = { id: OIL, name: "Oud Nights", tier: "woody" };
      // The name suggestions read an array; the exact match reads one row.
      return url.searchParams.has("search_text") ? json(route, [oil]) : json(route, oil);
    }
    if (url.pathname.endsWith("/fragrance_notes")) {
      if (state.notePrice == null) return route.fulfill({ status: 406, contentType: "application/json", body: JSON.stringify({ code: "PGRST116", details: "The result contains 0 rows", hint: null, message: "JSON object requested, multiple (or no) rows returned" }) });
      return json(route, { fragrance_id: OIL, user_id: USER.id, price_per_gram: state.notePrice, updated_at: state.noteAt, oil_type: "", notes: "" });
    }
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === "/api/me") return json(route, plan);
    if (url.pathname === "/api/inventory") {
      if (url.searchParams.get("resource") === "supplies") {
        if (req.method() === "GET" && url.searchParams.get("history")) return json(route, { movements: state.moves });
        if (req.method() === "GET") return json(route, { supplies: state.supplyList });
        const body = req.postDataJSON();
        sent.supplyMoves.push(body);
        if (body.kind === undefined) {
          const s = state.supplyList.find((x) => x.id === body.id);
          Object.assign(s, body.id !== undefined ? Object.fromEntries(Object.entries(body).filter(([k]) => k !== "id")) : {});
          return json(route, { supply: s });
        }
        const s = state.supplyList.find((x) => x.id === body.id);
        s.stock = body.kind === "counted" ? body.amount : body.kind === "bought" ? s.stock + body.amount : Math.max(s.stock - body.amount, 0);
        if (body.kind === "bought" && body.paid != null && body.amount > 0) s.unit_cost = body.paid / body.amount;
        state.moves.unshift({ id: crypto.randomUUID(), kind: body.kind, delta: body.amount, stock_after: s.stock, price_paid: body.paid ?? null, created_at: new Date().toISOString() });
        return json(route, { supply: s });
      }
      if (req.method() === "GET" && url.searchParams.get("history")) return json(route, { movements: state.moves });
      if (req.method() === "GET") return json(route, { items: [{ fragrance_id: OIL, name: "Oud Nights", tier: "woody", stock_g: state.stock, low_threshold_g: 10, last_paid: null }] });
      if (req.method() === "PATCH") {
        const body = req.postDataJSON();
        sent.stockMoves.push(body);
        const before = state.stock;
        state.stock = body.kind === "counted" ? body.grams : body.kind === "bought" ? state.stock + body.grams : Math.max(state.stock - body.grams, 0);
        state.moves.unshift({ id: crypto.randomUUID(), kind: body.kind, delta_g: state.stock - before, stock_after_g: state.stock, batch_id: null, price_paid: body.paid ?? null, created_at: new Date().toISOString() });
        const priced = body.kind === "bought" && body.paid != null && body.grams > 0;
        if (priced) { state.notePrice = body.paid / body.grams; state.noteAt = new Date().toISOString(); }
        return json(route, { item: { fragrance_id: OIL, stock_g: state.stock }, ...(priced ? { price_per_gram: state.notePrice } : {}) });
      }
    }
    if (url.pathname === "/api/batches") {
      if (req.method() === "GET") return json(route, { batches: batch ? [batch] : [] });
      if (req.method() === "PATCH") {
        const body = req.postDataJSON();
        sent.edits.push(body);
        for (const [k, v] of Object.entries(body.edit)) batch[k] = v === "" ? null : /^-?\d+(\.\d+)?$/.test(String(v)) ? Number(v) : v;
        return json(route, { batch });
      }
      if (req.method() === "POST") {
        sent.logs.push(req.postDataJSON());
        return json(route, { success: true, batch: { ...req.postDataJSON(), batch_no: 3 }, duplicate: false }, 201);
      }
    }
    return json(route, {});
  });
  return { sent, state };
}

// The Bench's "Add details" may start closed; open it without closing an open one.
async function openDetails(page) {
  const det = page.locator("[data-add-details]");
  if (!(await det.evaluate((e) => e.open))) await det.locator("summary").click();
}

function pricedBatch() {
  const started = new Date(Date.now() - 20 * DAY - 3600000);
  return {
    id: BATCH_ID, user_id: USER.id, batch_no: 2, fragrance_name: "Oud Nights", tier: "woody", concentration_pct: 20, amount: 50, unit: "ml",
    blend_date: localDate(started), created_at: started.toISOString(), remind: false, state: "resting", state_at: null, yield_ml: null, bottles: 2,
    oil_g: 9.5, oil_ml: 10, ethanol_g: 32.4, ethanol_ml: 40, total_g: 41.9, total_ml: 50, basis: "volume", price_per_gram: null,
    ethanol_type: null, ethanol_price_per_l: null, packaging_cost: null, batch_checkins: [], shared_recipes: null,
  };
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  test(`${locale}: add an ethanol type, type its price, reload and see it filled`, async ({ page }) => {
    await app(page, locale, { plan: FREE });
    await page.goto(locale === "ar" ? "/ar/bench" : "/bench");
    await openDetails(page);
    const block = page.locator("[data-ethanol-type]").first();
    const select = block.locator("[data-ethanol-select]");
    await expect(select).toBeVisible();
    await expect(select.locator("option")).toHaveText(["", m.calc.ethanolType.addType]); // no generic default type

    await select.selectOption({ label: m.calc.ethanolType.addType });
    await block.getByLabel(m.calc.ethanolType.nameLabel).fill("Supplier A 96%");
    await block.getByRole("button", { name: m.calc.ethanolType.add, exact: true }).click();
    await expect(select.locator("option:checked")).toHaveText("Supplier A 96%");
    const chosen = await select.inputValue();

    const price = block.locator("[data-ethanol-price]");
    await price.fill("180");
    await price.press("Tab");
    await expect(block.locator("[data-save-state]")).toContainText(fill(m.calc.ethanolType.savedFor, { name: "Supplier A 96%" }));

    await page.reload();
    await openDetails(page);
    const again = page.locator("[data-ethanol-type]").first();
    await expect(again.locator("[data-ethanol-select]")).toHaveValue(chosen);
    await expect(again.locator("[data-ethanol-price]")).toHaveValue("180");

    const { violations } = await new AxeBuilder({ page }).include("[data-ethanol-type]").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });

  test(`${locale}: Bought with Paid is sent, shown in History and remembered`, async ({ page }) => {
    const { sent } = await app(page, locale, { plan: PRO });
    await page.goto("/app/inventory");
    await expect(page.getByText("Oud Nights").first()).toBeVisible();
    await page.getByRole("spinbutton", { name: `${m.inventory.amountField.bought} Oud Nights` }).fill("100");
    await page.locator("[data-inventory-paid]").fill("240");
    await page.locator("[data-move-record]").click();
    await expect(page.getByText("140.00 g", { exact: true })).toBeVisible();
    expect(sent.stockMoves[0]).toMatchObject({ kind: "bought", grams: 100, paid: 240 });
    await expect(page.locator("[data-last-paid]")).toContainText(fill(m.inventory.lastPaid, { paid: "240.00", grams: "100.00", date: fmtDay(locale, new Date().toISOString()) }));

    await page.locator("[data-stock-history] summary").click();
    const first = page.locator("[data-stock-history] li").first();
    await expect(first).toContainText(fill(m.inventory.historyPaid, { paid: "240.00" }));

    const { violations } = await new AxeBuilder({ page }).include("main").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });

  test(`${locale}: the Journal's edit takes the prices and the cost per bottle appears`, async ({ page }) => {
    const { sent } = await app(page, locale, { plan: PRO, batch: pricedBatch() });
    await page.goto(`${locale === "ar" ? "/ar" : ""}/journal?batch=${BATCH_ID}`);
    await unfold(page);
    const record = page.locator("[data-record]");
    const addPrices = record.locator("[data-add-prices]");
    await expect(addPrices).toContainText(m.batches.addPrices);
    await addPrices.click();
    await expect(record.getByLabel(m.batches.edit.pricePerGram)).toBeFocused();
    await record.getByLabel(m.batches.edit.pricePerGram).fill("2.4");
    await record.getByLabel(m.batches.edit.ethanolPricePerL).fill("180");
    await record.getByLabel(m.batches.edit.packagingCost).fill("45");
    await record.getByRole("button", { name: m.batches.edit.save }).click();
    expect(sent.edits).toEqual([{ id: BATCH_ID, edit: { price_per_gram: "2.4", ethanol_price_per_l: "180", packaging_cost: "45" } }]);
    await expect(record.getByText(m.batches.costPerBottle)).toBeVisible();
    await expect(record).toContainText("60.00");
    await expect(record.locator("[data-add-prices]")).toHaveCount(0);
    // 9.5 g × 2.4 + 40 mL × 180/L = 30 for 50 mL; at the default 60% margin, retail = cost / 0.4, up to the next 5.
    const sizes = record.locator("[data-size-prices]");
    await expect(sizes).toContainText(fill(m.batches.sizePrices.title, { margin: 60 }));
    await expect(sizes.locator("tbody tr")).toHaveText([/100.*60\.00.*150\.00/, /50.*30\.00.*75\.00/, /30.*18\.00.*45\.00/, /10.*6\.00.*15\.00/]);

    const { violations } = await new AxeBuilder({ page }).include("main").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

test("en: the price paid for an oil fills the Bench's oil price", async ({ page }) => {
  await app(page, "en", { plan: PRO, notePrice: 2.4 });
  await page.goto("/bench");
  await page.locator("#calc-name").fill("Oud Nights");
  await expect(page.locator("#cost-oil")).toHaveValue("2.4", { timeout: 15000 });
  await expect(page.locator("[data-cost-body]")).toContainText(fill(en.calc.lastPaidOil, { price: "2.40", date: fmtDay("en", "2026-12-10T10:00:00Z") }));
});

test("en: supplies marked per bottle fill the packaging price", async ({ page }) => {
  await app(page, "en", {
    plan: PRO,
    supplies: [
      { id: "s1", name: "30 mL bottle", unit: "pcs", stock: 10, warn_below: null, unit_cost: 12, per_bottle: true },
      { id: "s2", name: "Gold cap", unit: "pcs", stock: 10, warn_below: null, unit_cost: 3.5, per_bottle: true },
      { id: "s3", name: "Sprayer", unit: "pcs", stock: 10, warn_below: null, unit_cost: 40, per_bottle: false },
    ],
  });
  await page.goto("/bench");
  await expect(page.locator("#cost-pack")).toHaveValue("15.5", { timeout: 15000 });
  await expect(page.locator("[data-cost-body]")).toContainText(fill(en.calc.packFromSupplies, { names: "30 mL bottle, Gold cap" }));
});

test("en: a supply's Paid sets its cost each; cost each and per-bottle save on their own", async ({ page }) => {
  const { sent } = await app(page, "en", {
    plan: PRO,
    supplies: [{ id: "s1", name: "30 mL bottle", unit: "pcs", stock: 0, warn_below: null, unit_cost: null, per_bottle: false }],
  });
  await page.goto("/app/inventory");
  const card = page.locator('[data-supply="30 mL bottle"]');
  await expect(card).toBeVisible();
  await card.locator("[data-supply-amount]").fill("50");
  await card.locator("[data-supply-paid]").fill("600");
  await card.locator("[data-supply-record]").click();
  await expect(card.locator("[data-supply-cost]")).toHaveValue("12");
  expect(sent.supplyMoves[0]).toMatchObject({ kind: "bought", amount: 50, paid: 600 });

  await card.locator("[data-supply-cost]").fill("15");
  await card.locator("[data-supply-cost]").press("Tab");
  await expect.poll(() => sent.supplyMoves.some((b) => b.unit_cost === 15)).toBe(true);

  await card.locator("[data-supply-per-bottle]").click();
  await expect.poll(() => sent.supplyMoves.some((b) => b.per_bottle === true)).toBe(true);
  await expect(card.locator("[data-supply-per-bottle]")).toBeChecked();

  // Measure colours once the buttons' colour transitions have finished.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
  const { violations } = await new AxeBuilder({ page }).include("[data-supplies]").withTags(AXE).analyze();
  expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
});

test("en: the Journal's edit picks a saved ethanol type and fills its price", async ({ page }) => {
  const types = [{ id: "t1", name: "Supplier A 96%", price_per_l: 200, last_used_at: null, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z" }];
  const { sent } = await app(page, "en", { plan: PRO, batch: pricedBatch(), types });
  await page.goto(`/journal?batch=${BATCH_ID}`);
  await unfold(page);
  const record = page.locator("[data-record]");
  await record.getByRole("button", { name: en.batches.edit.open, exact: true }).click();
  const select = record.getByLabel(en.batches.edit.ethanolType);
  await expect(select.locator("option")).toHaveCount(3);
  await select.selectOption({ label: fill(en.batches.edit.ethanolOption, { name: "Supplier A 96%", price: "200.00" }) });
  await expect(record.getByLabel(en.batches.edit.ethanolPricePerL)).toHaveValue("200");
  await record.getByRole("button", { name: en.batches.edit.save }).click();
  expect(sent.edits).toEqual([{ id: BATCH_ID, edit: { ethanol_type: "Supplier A 96%", ethanol_price_per_l: "200" } }]);
});

test("en: the Journal's edit adds a type with its price and removes one", async ({ page }) => {
  const types = [{ id: "t0", name: "Ethanol 96%", price_per_l: null, last_used_at: null, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z" }];
  const { sent, state } = await app(page, "en", { plan: PRO, batch: pricedBatch(), types });
  await page.goto(`/journal?batch=${BATCH_ID}`);
  await unfold(page);
  const record = page.locator("[data-record]");
  await record.getByRole("button", { name: en.batches.edit.open, exact: true }).click();
  const select = record.getByLabel(en.batches.edit.ethanolType);

  await select.selectOption({ label: "Ethanol 96%" });
  const remove = record.locator("[data-ethanol-remove]");
  await remove.click();
  await expect(remove).toHaveText(fill(en.batches.edit.ethanolRemoveConfirm, { name: "Ethanol 96%" }));
  await remove.click();
  await expect.poll(() => state.types.length).toBe(0);

  await select.selectOption({ label: en.calc.ethanolType.addType });
  const add = record.locator("[data-ethanol-add]");
  await add.getByLabel(en.calc.ethanolType.nameLabel).fill("Panda Mist");
  await add.getByLabel(en.calc.ethanolType.priceLabel).fill("275");
  await add.getByRole("button", { name: en.calc.ethanolType.add, exact: true }).click();
  await expect(select.locator("option:checked")).toHaveText(fill(en.batches.edit.ethanolOption, { name: "Panda Mist", price: "275.00" }));
  await expect(record.getByLabel(en.batches.edit.ethanolPricePerL)).toHaveValue("275");
  expect(state.types.map((x) => [x.name, x.price_per_l])).toEqual([["Panda Mist", 275]]);
  await record.getByRole("button", { name: en.batches.edit.save }).click();
  expect(sent.edits).toEqual([{ id: BATCH_ID, edit: { ethanol_type: "Panda Mist", ethanol_price_per_l: "275" } }]);

  const { violations } = await new AxeBuilder({ page }).include("[data-record]").withTags(AXE).analyze();
  expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
});

test("en: Free's Journal edit has the oil price and ethanol type, not the stored prices", async ({ page }) => {
  await app(page, "en", { plan: FREE, batch: { ...pricedBatch(), price_per_gram: 2.4 } });
  await page.goto(`/journal?batch=${BATCH_ID}`);
  await unfold(page);
  const record = page.locator("[data-record]");
  await expect(record.locator("[data-add-prices]")).toHaveCount(0);
  await expect(record.locator("[data-size-prices]")).toHaveCount(0);
  await record.getByRole("button", { name: en.batches.edit.open, exact: true }).click();
  await expect(record.getByLabel(en.batches.edit.pricePerGram)).toBeVisible();
  await expect(record.getByLabel(en.batches.edit.ethanolType)).toBeVisible();
  await expect(record.getByLabel(en.batches.edit.ethanolPricePerL)).toHaveCount(0);
  await expect(record.getByLabel(en.batches.edit.packagingCost)).toHaveCount(0);
});
