import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn } from "./helpers.js";

// Supplies (0049, owner's go-ahead 2026-12-07): bottles, caps, packaging and
// alcohol counted by hand in Inventory, with history, and low ones on the
// Bench's "Low on" line. Fake API; the database side is supabase/tests/supplies.sql.
test.use({ serviceWorkers: "block" });

const AXE = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 1 };
const fill = (s, vars) => Object.entries(vars).reduce((x, [k, v]) => x.replaceAll(`{${k}}`, String(v)), s);

async function app(page, locale, sent, start = []) {
  await page.addInitScript(() => localStorage.setItem("kyphira.renameNoticeDismissed", "1"));
  await signIn(page);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z", bench_tour_at: "2026-10-01T00:00:00Z" }]);
    return json(route, []);
  });
  const items = [...start];
  const moves = [];
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === "/api/me") return json(route, PRO);
    if (url.pathname !== "/api/inventory") return json(route, {});
    if (url.searchParams.get("resource") !== "supplies") return json(route, { items: [] });
    if (url.searchParams.get("history")) return json(route, { movements: moves });
    if (req.method() === "GET") return json(route, { supplies: items });
    const body = req.postDataJSON();
    sent.push({ method: req.method(), ...body });
    if (req.method() === "POST") {
      const s = { id: crypto.randomUUID(), name: body.name, unit: body.unit, stock: 0, warn_below: body.warn_below };
      items.push(s);
      return json(route, { supply: s }, 201);
    }
    const s = items.find((x) => x.id === body.id);
    const before = s.stock;
    s.stock = body.kind === "counted" ? body.amount : body.kind === "bought" ? s.stock + body.amount : Math.max(s.stock - body.amount, 0);
    moves.unshift({ id: `m${moves.length}`, kind: body.kind, delta: s.stock - before, stock_after: s.stock, created_at: "2026-12-07T10:00:00Z" });
    return json(route, { supply: s });
  });
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  test(`${locale}: add a supply, record what was bought and used, see its history`, async ({ page }) => {
    const sent = [];
    await app(page, locale, sent);
    await page.goto("/app/inventory");
    const section = page.locator("[data-supplies]");
    await expect(section.getByText(m.inventory.supplies.empty)).toBeVisible();

    await section.getByRole("textbox", { name: m.inventory.supplies.name }).fill("Gold cap");
    await section.getByRole("spinbutton", { name: m.inventory.supplies.warn }).first().fill("10");
    await section.getByRole("button", { name: m.inventory.supplies.add }).click();
    const card = page.locator('[data-supply="Gold cap"]');
    await expect(card.locator("[data-supply-stock]")).toHaveText(`0 ${m.inventory.supplies.unitShort.pcs}`);
    expect(sent[0]).toMatchObject({ method: "POST", name: "Gold cap", unit: "pcs", warn_below: 10 });

    const unit = m.inventory.supplies.unitShort.pcs;
    await card.locator("[data-supply-amount]").fill("50");
    await card.locator("[data-supply-record]").click();
    await expect(card.locator("[data-supply-stock]")).toHaveText(`50 ${unit}`);
    await card.getByRole("combobox", { name: `${m.inventory.kindField} Gold cap` }).selectOption("used");
    await card.getByRole("spinbutton", { name: `${fill(m.inventory.supplies.amount.used, { unit })} Gold cap` }).fill("12");
    await card.locator("[data-supply-record]").click();
    await expect(card.locator("[data-supply-stock]")).toHaveText(`38 ${unit}`);
    expect(sent[2]).toMatchObject({ method: "PATCH", kind: "used", amount: 12 });

    await card.locator("[data-supply-history] summary").click();
    const list = card.locator("[data-supply-history] li");
    await expect(list).toHaveCount(2);
    await expect(list.first()).toContainText(m.inventory.supplies.kinds.used);
    await expect(list.first()).toContainText(fill(m.inventory.supplies.historyLine, { change: "−12", after: "38", unit }));

    const { violations } = await new AxeBuilder({ page }).include("main").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

test("a low supply joins the Bench's Low on line", async ({ page }) => {
  await app(page, "en", [], [{ id: "s1", name: "30 mL bottle", unit: "pcs", stock: 3, warn_below: 5 }, { id: "s2", name: "Box", unit: "pcs", stock: 9, warn_below: 5 }]);
  await page.goto("/bench");
  const low = page.locator("[data-bench-low]");
  await expect(low).toContainText("30 mL bottle");
  await expect(low).not.toContainText("Box");
});
