import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { USER, json, signIn } from "./helpers.js";

// Batch states (0046, V2 audit item 4, owner 2026-12-06): Free. A resting
// batch can be marked ready early by smell, or set aside; both undo with
// "Back to resting". A batch set aside owes no note: it leaves Smell today,
// the badge and "Note due". Phone and desktop by project.
test.use({ serviceWorkers: "block" });

const DAY = 86400000;
const AXE = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const FREE = { plan: "free", name: "Free", features: ["cards.download"], batchCap: 25, formulaCap: null, ingredientCap: 3, journalWindow: 3, trial: null, batchesUsed: 2 };
const id = (n) => `bbbbbbbb-bbbb-4bbb-8bbb-00000000000${n}`;
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function batch(n, name, daysAgo, extra = {}) {
  const started = new Date(Date.now() - daysAgo * DAY - 3600000);
  return {
    id: id(n), user_id: USER.id, batch_no: n, fragrance_name: name, tier: "woody", concentration_pct: 20, amount: 50, unit: "ml",
    blend_date: localDate(started), created_at: started.toISOString(), remind: false, state: "resting", state_at: null,
    oil_g: 9.5, oil_ml: 10, ethanol_g: 32.4, ethanol_ml: 40, total_g: 41.9, total_ml: 50, basis: "volume",
    batch_checkins: [], shared_recipes: null, ...extra,
  };
}

async function app(page, { locale = "en", batches }) {
  const sent = [];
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
    if (url.pathname === "/api/batches" && req.method() === "GET") return json(route, { batches });
    if (url.pathname === "/api/batches" && req.method() === "PATCH") {
      const body = req.postDataJSON();
      sent.push(body);
      const b = batches.find((x) => x.id === body.id);
      Object.assign(b, { state: body.state, state_at: body.state === "resting" ? null : new Date().toISOString() });
      return json(route, { batch: b });
    }
    return json(route, {});
  });
  return sent;
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  const s = m.journal.page.state;
  test(`${locale}: mark a batch ready early, set it aside, and put it back`, async ({ page }) => {
    const sent = await app(page, { locale, batches: [batch(2, "Oud Nights", 20)] });
    await page.goto(`${locale === "ar" ? "/ar" : ""}/journal?batch=${id(2)}`);
    const card = page.locator("section[aria-labelledby='journal-batch']");
    await expect(card.locator("[data-batch-state='resting']")).toBeVisible();
    await expect(card.locator("[data-ready-fill]")).toHaveCount(0);

    await card.getByRole("button", { name: s.markReady }).click();
    await expect(card.locator("[data-batch-state='ready']")).toBeVisible();
    expect(sent[0]).toEqual({ id: id(2), state: "ready" });
    await expect(card.locator("[data-state-line]")).toBeVisible();
    await expect(card.locator("[data-ready-fill]")).toHaveCount(1);
    await expect(card.locator('[data-rest-state="rested"]')).toHaveCount(0);
    await expect(card.locator("[data-journal-day]")).toHaveText(m.journal.page.roomRest.replace("{days}", "20 / 90"));
    await expect(card.getByRole("button", { name: s.markReady })).toHaveCount(0);

    const { violations } = await new AxeBuilder({ page }).include("main").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);

    await card.getByRole("button", { name: s.setAside, exact: true }).click();
    await expect(card.locator("[data-batch-state='set_aside']")).toBeVisible();
    expect(sent[1]).toEqual({ id: id(2), state: "set_aside" });
    await expect(card.locator("[data-ready-fill]")).toHaveCount(0);

    await card.getByRole("button", { name: s.resting }).click();
    await expect(card.locator("[data-batch-state='resting']")).toBeVisible();
    expect(sent[2]).toEqual({ id: id(2), state: "resting" });
    await expect(card.getByRole("button", { name: s.markReady })).toBeVisible();
  });
}

test("a batch set aside owes no note: off Smell today, no Note due, its row says Set aside", async ({ page }) => {
  // Both owe their Day 1 note; only the resting one should ask for it.
  await app(page, { batches: [
    batch(2, "Oud Nights", 3, { state: "set_aside", state_at: new Date(Date.now() - DAY).toISOString() }),
    batch(1, "Neroli Eau", 3),
  ] });
  await page.goto("/journal");
  await expect(page.locator("[data-today-card]")).toHaveCount(1);
  await expect(page.locator("[data-today-strip]")).toContainText("Neroli Eau");
  const aside = page.locator(`[data-batch='${id(2)}']`);
  await expect(aside.locator("[data-state='set_aside']")).toHaveText(en.journal.page.state.asideLabel);
  await expect(aside.locator("[data-due]")).toHaveCount(0);
  await expect(page.locator(`[data-batch='${id(1)}'] [data-due]`)).toHaveCount(1);
  // Needs a note puts it last.
  await expect(page.locator("[data-batch]").last()).toHaveAttribute("data-batch", id(2));
});
