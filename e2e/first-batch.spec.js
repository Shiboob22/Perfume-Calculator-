import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { USER, json, signIn } from "./helpers.js";

// Sign-up to first batch (docs/redesign/Kyphira-First-Batch_Brief_v1.md): a new
// account lands on the Bench with no questions and no tour, pours along in one
// tap, and is asked for a name only at the end.
test.use({ serviceWorkers: "block", reducedMotion: "reduce", storageState: { cookies: [], origins: [] } });

const msgs = { en, ar };
const fill = (pattern, tokens) => Object.entries(tokens).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), pattern);

// A brand-new Free account: no profile row, no batches. `profileDown` fails every profile call.
async function newAccount(page, { locale = "en", profileDown = false, batchesUsed = 0 } = {}) {
  const db = { profile: null, saves: [], batches: [], batchesUsed };
  await signIn(page);
  await page.addInitScript((l) => localStorage.setItem("sh-locale", l), locale);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    if (pathname.endsWith("/auth/v1/user")) return json(route, USER);
    if (pathname.endsWith("/profiles")) {
      if (profileDown) return json(route, { message: "down" }, 500);
      if (req.method() === "GET") return json(route, db.profile ? [db.profile] : []);
      const body = req.postDataJSON();
      db.saves.push(body);
      db.profile = { ...db.profile, ...body };
      return json(route, db.profile);
    }
    if (pathname.endsWith("/ensure_fragrance")) return json(route, [{ id: "22222222-2222-4222-8222-222222222222", name: "Oud Nights", tier: "fresh" }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    if (pathname === "/api/me") return json(route, { plan: "free", name: "Free", features: [], batchCap: 25, journalWindow: 3, batchesUsed: db.batchesUsed });
    if (pathname === "/api/batches" && req.method() === "POST") {
      const body = req.postDataJSON();
      db.batches.push(body);
      db.batchesUsed += 1;
      return json(route, { batch: { ...body, user_id: USER.id, batch_no: db.batches.length } }, 201);
    }
    if (pathname === "/api/batches") return json(route, { batches: [] });
    return json(route, {});
  });
  return db;
}

// From Prepare to the last step, pouring the targets.
async function pourToTheEnd(page, m, oil, ethanol) {
  const next = page.getByRole("button", { name: m.bench.next, exact: true });
  await page.getByRole("checkbox", { name: m.bench.prepare.confirm }).check();
  await next.click(); // tare
  await next.click(); // the oil
  await page.locator("#bench-pour-0").fill(oil);
  await next.click(); // the alcohol
  await page.getByRole("spinbutton").first().fill(ethanol);
  await next.click(); // mix
  await next.click(); // check
  await next.click(); // label and log
  await expect(page.getByRole("heading", { name: m.bench.label.title })).toBeVisible();
}

for (const locale of ["en", "ar"]) {
  const m = msgs[locale];
  const bench = locale === "ar" ? "/ar/bench" : "/bench";

  test(`${locale}: a new account goes straight to the Bench and pours its first batch`, async ({ page }) => {
    const db = await newAccount(page, { locale });
    await page.goto(bench);
    await expect(page.locator("#calc-size")).toHaveValue("50");
    await expect.poll(() => db.saves.length).toBe(1);
    expect(db.saves[0]).toMatchObject({ locale, onboarded_at: expect.any(String) });
    expect(db.saves[0]).not.toHaveProperty("signup_ref");

    // Nothing opens by itself; the tour can still be asked for.
    await page.waitForTimeout(1200);
    await expect(page.locator("[data-tour-card]")).toHaveCount(0);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page.locator("[data-take-tour]")).toBeVisible();

    // One button, under Strength, before the rest of the sheet.
    const pour = page.getByRole("button", { name: m.bench.start, exact: true });
    await expect(pour).toHaveCount(1);
    expect(await pour.evaluate((el) => {
      const tiers = document.querySelector("#calc-size").compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING;
      return Boolean(tiers && (el.compareDocumentPosition(document.querySelector("#calc-readout")) & Node.DOCUMENT_POSITION_FOLLOWING));
    })).toBe(true);
    expect((await new AxeBuilder({ page }).include("[data-tour=sheet]").analyze()).violations).toEqual([]);

    await pour.click();
    await expect(page.locator("[data-assumes]")).toContainText(fill(m.bench.prepare.family, { family: m.families.fresh.label, d: "0.87" }));
    await pourToTheEnd(page, m, "8.70", "32.40");

    // The name is asked here because the Bench had none, and survives a reload.
    const name = page.getByLabel(m.bench.label.fragrance, { exact: true });
    await name.fill("Oud Nights");
    await page.reload();
    await expect(name).toHaveValue("Oud Nights");
    expect((await new AxeBuilder({ page }).include("main").analyze()).violations).toEqual([]);
    await page.getByRole("button", { name: m.bench.label.log, exact: true }).click();
    await expect(page.getByText(fill(m.calc.loggedNo, { no: "001" }))).toBeVisible();
    expect(db.batches).toHaveLength(1);
    expect(db.batches[0].name ?? db.batches[0].fragrance_name).toBe("Oud Nights");
    await expect(page.locator("dialog[open]")).toHaveCount(0);

    // The bottle just poured is the usual one from now on.
    await expect.poll(() => db.profile.default_bottle).toBe(50);
    expect(db.profile.default_unit).toBe("ml");
    await page.getByRole("button", { name: m.bench.after.calculator }).click();
    await expect(page.locator("[data-pour-along]")).toBeVisible();
    await expect(page.locator("[data-take-tour]")).toHaveCount(0);
  });

  test(`${locale}: an impossible bottle turns Pour along off and says why`, async ({ page }) => {
    await newAccount(page, { locale });
    await page.goto(bench);
    const pour = page.locator("[data-pour-along]");
    await page.locator("#calc-size").fill("0");
    await expect(pour).toBeDisabled();
    await expect(pour).toHaveAccessibleDescription(m.calc.warnings.amount_not_positive);
    await expect(page.getByRole("button", { name: m.calc.log, exact: true })).toBeDisabled();
    await page.locator("#calc-size").fill("30");
    await expect(pour).toBeEnabled();
    await expect(page.locator("#pour-along-off")).toHaveCount(0);
  });
}

test("the family can be changed from Pour along, and by weight there is nothing to assume", async ({ page }) => {
  await newAccount(page);
  await page.goto("/bench");
  await page.locator("[data-pour-along]").click();
  await page.getByRole("button", { name: en.bench.prepare.change }).click();
  await page.locator("#calc-family").selectOption("oriental");
  await page.locator("[data-pour-along]").click();
  await expect(page.locator("[data-assumes]")).toContainText("1.02 g/mL");
  await page.getByRole("button", { name: en.bench.exit }).click();
  await page.getByRole("combobox", { name: en.calc.unit }).selectOption("g");
  await page.locator("[data-pour-along]").click();
  await expect(page.getByRole("heading", { name: en.bench.prepare.title, level: 1 })).toBeVisible();
  await expect(page.locator("[data-assumes]")).toHaveCount(0);
});

test("a saved usual bottle is kept when another size is logged", async ({ page }) => {
  const db = await newAccount(page);
  db.profile = { locale: "en", default_unit: "ml", default_bottle: 30, onboarded_at: "2026-10-01T00:00:00Z" };
  await page.goto("/bench?size=100&unit=ml&name=Oud%20Nights");
  await page.getByRole("button", { name: en.calc.log, exact: true }).click();
  await expect(page.locator("[data-journal-door]")).toBeVisible();
  expect(db.saves).toEqual([]);
});

test("a profile that cannot be read never blocks the Bench, and nothing is saved over it", async ({ page }) => {
  const db = await newAccount(page, { profileDown: true });
  await page.goto("/bench?name=Oud%20Nights");
  await expect(page.locator("#calc-size")).toHaveValue("50");
  await page.getByRole("button", { name: en.calc.log, exact: true }).click();
  await expect(page.locator("[data-journal-door]")).toBeVisible();
  expect(db.saves).toEqual([]);
});

test("signing in from Pricing's Pro link still ends at Account's Pro section", async ({ page }) => {
  const db = await newAccount(page);
  await page.goto("/app/account");
  await expect(page).toHaveURL(/\/app\/account#pro$/);
  await expect(page.locator("#pro")).toBeInViewport();
  // A size set here is saved with its unit, or the Bench would ignore it.
  const bottle = page.getByLabel(en.account.prefs.bottle);
  await bottle.fill("30");
  await bottle.blur();
  await expect.poll(() => db.profile.default_bottle).toBe(30);
  expect(db.profile.default_unit).toBe("ml");
});
