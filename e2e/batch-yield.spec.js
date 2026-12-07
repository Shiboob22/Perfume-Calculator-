import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { USER, json, signIn, unfold } from "./helpers.js";

// Batch yield (0047, V2 audit P2, owner 2026-12-06): Free. The batch's Edit
// form takes what it gave once bottled; the Journal record says how that
// compares with what the mix came to. Phone and desktop by project.
test.use({ serviceWorkers: "block" });

const DAY = 86400000;
const AXE = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const FREE = { plan: "free", name: "Free", features: ["cards.download"], batchCap: 25, formulaCap: null, ingredientCap: 3, journalWindow: 3, trial: null, batchesUsed: 1 };
const ID = "bbbbbbbb-bbbb-4bbb-8bbb-000000000002";
const started = new Date(Date.now() - 20 * DAY - 3600000);
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

async function app(page, locale) {
  const sent = [];
  const b = {
    id: ID, user_id: USER.id, batch_no: 2, fragrance_name: "Oud Nights", tier: "woody", concentration_pct: 20, amount: 50, unit: "ml",
    blend_date: localDate(started), created_at: started.toISOString(), remind: false, state: "resting", state_at: null, yield_ml: null,
    oil_g: 9.5, oil_ml: 10, ethanol_g: 32.4, ethanol_ml: 40, total_g: 41.9, total_ml: 50, basis: "volume",
    batch_checkins: [], shared_recipes: null,
  };
  await page.addInitScript(() => localStorage.setItem("kyphira.renameNoticeDismissed", "1"));
  await signIn(page);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z", bench_tour_at: "2026-10-01T00:00:00Z" }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === "/api/me") return json(route, FREE);
    if (url.pathname === "/api/batches" && req.method() === "GET") return json(route, { batches: [b] });
    if (url.pathname === "/api/batches" && req.method() === "PATCH") {
      const body = req.postDataJSON();
      sent.push(body);
      Object.assign(b, { yield_ml: body.edit.yield_ml === "" ? null : Number(body.edit.yield_ml) });
      return json(route, { batch: b });
    }
    return json(route, {});
  });
  return sent;
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  test(`${locale}: record a batch's yield and read it in the record`, async ({ page }) => {
    const sent = await app(page, locale);
    await page.goto(`${locale === "ar" ? "/ar" : ""}/journal?batch=${ID}`);
    await unfold(page);
    const record = page.locator("[data-record]");
    await expect(record.locator("[data-yield]")).toHaveCount(0);

    await record.getByRole("button", { name: m.batches.edit.open, exact: true }).click();
    await record.getByLabel(m.batches.edit.yield).fill("48");
    await record.getByRole("button", { name: m.batches.edit.save }).click();

    // 48 of the planned 50 mL (no grams weighed): 4 % less.
    const line = m.journal.page.record.yield.less
      .replace("{yield}", "48.00").replace("{made}", "50.00").replace("{pct}", "4.00").replaceAll("{ml}", m.units.ml);
    await expect(record.locator("[data-yield]")).toHaveText(line);
    expect(sent).toEqual([{ id: ID, edit: { yield_ml: "48" } }]);

    const { violations } = await new AxeBuilder({ page }).include("main").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  });
}
