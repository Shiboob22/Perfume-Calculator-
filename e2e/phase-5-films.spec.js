import { expect, test } from "@playwright/test";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { USER, json, signIn } from "./helpers.js";

// Capture the shipped effects one at a time. The profile and catalogue are test fixtures.
test.skip(!process.env.PHASE5_FILM, "set PHASE5_FILM=1 to record the handover clips");
test.use({ viewport: { width: 720, height: 900 }, video: { mode: "on", size: { width: 720, height: 900 } }, reducedMotion: "no-preference", serviceWorkers: "block" });

const id = "88888888-8888-4888-8888-000000000001";
const today = "2026-12-15T12:00:00Z";
const name = "Citrus Dawn";
const batch = { id, user_id: USER.id, batch_no: 1, fragrance_name: name, tier: "fresh", concentration_pct: 25,
  amount: 100, unit: "ml", oil_g: 23.75, ethanol_g: 60.75, blend_date: "2026-12-15", created_at: today, batch_checkins: [] };
const fragrance = { id, name, brand: "Example studio", year: 2020, gender: "unisex", tier: "fresh",
  top_notes: ["Lemon", "Bergamot"], middle_notes: ["Neroli"], base_notes: ["Cedar"], accords: ["Citrus"], status: "approved" };

async function setup(page, locale, { empty = false, frame = null } = {}) {
  await signIn(page);
  await page.clock.setFixedTime(new Date(today));
  await page.addInitScript(({ locale, frame }) => {
    for (const flag of ["motion", "atlas", "wardrobe", "compounding", "imagery"]) localStorage.setItem(`kyphira.flag.${flag}`, "1");
    localStorage.setItem("sh-locale", locale);
    localStorage.setItem("kyphira.ambientStopped", "1");
    sessionStorage.setItem("kyphira.intro", "1");
    sessionStorage.setItem("sh-bench", JSON.stringify({ amount: 100, unit: "ml", concPct: 25, densities: { oil: 0.95, ethanol: 0.81 } }));
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
    if (frame) {
      const observer = new MutationObserver(() => {
        const element = document.querySelector(frame);
        if (element) {
          element.scrollIntoView({ block: "center", behavior: "instant" });
          observer.disconnect();
        }
      });
      observer.observe(document, { subtree: true, childList: true, attributes: true });
    }
  }, { locale, frame });
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    const rows = (list) => json(route, req.headers().accept?.includes("pgrst.object") ? list[0] ?? null : list);
    if (pathname.endsWith("/auth/v1/user")) return json(route, USER);
    if (pathname.endsWith("/profiles")) return rows([{ locale, onboarded_at: today, bench_tour_at: today, default_unit: "ml", default_bottle: 100 }]);
    if (pathname.endsWith("/rest/v1/fragrances")) return rows([fragrance]);
    if (pathname.endsWith("/similar_fragrances")) return json(route, { similar: [], same_brand: [] });
    if (pathname.endsWith("/atlas_wear_stats")) return json(route, { shown: false });
    if (pathname.endsWith("/wardrobe_bottles")) return json(route, [{ id, name, kind: "bottle", status: "owned", family: "fresh", clusters: [] }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/api/me") return json(route, { plan: "free", name: "Free", features: [], batchCap: 25, journalWindow: 3 });
    if (pathname === "/api/batches") return json(route, { batches: empty ? [] : [batch] });
    if (pathname === "/api/checkins" && route.request().method() === "POST") return json(route, { checkin: { ...route.request().postDataJSON(), created_at: today } }, 201);
    return json(route, {});
  });
}

const hold = (page, ms = 900) => page.waitForTimeout(ms);
const animation = (locator, pseudo = null) => locator.evaluate((el, pseudo) => getComputedStyle(el, pseudo).animationName, pseudo);

for (const [locale, copy] of [["en", en], ["ar", ar]]) {
  test.describe(locale, () => {
    test.beforeEach(() => test.skip(test.info().project.name !== "desktop", "recorded using the desktop Chromium project"));

    test("room tile", async ({ page }) => {
      await setup(page, locale);
      await page.goto(locale === "ar" ? "/ar" : "/");
      const tile = page.locator('[data-room="journal"] a');
      await tile.scrollIntoViewIfNeeded();
      await page.mouse.move(4, 4);
      await hold(page, 350);
      await tile.hover();
      await expect(tile.locator("img")).toHaveCSS("scale", "1.03");
      await hold(page);
    });

    test("room name", async ({ page }) => {
      await setup(page, locale);
      await page.goto("/bench");
      const source = page.locator('[data-mo-share="room-journal"]:visible');
      await expect(source).toBeVisible();
      await hold(page, 450);
      await source.click();
      await expect(page.locator('[data-mo-share-to="room-journal"]')).toBeVisible();
      await hold(page);
    });

    test("Wardrobe shadow", async ({ page }) => {
      await setup(page, locale, { frame: "[data-set-down]" });
      await page.goto("/wardrobe");
      const answer = page.locator("[data-set-down]");
      await expect(answer).toBeInViewport();
      expect(await animation(answer, "::after")).toBe("mo-set-down");
      await hold(page, 1400);
    });

    test("Atlas pyramid", async ({ page }) => {
      await setup(page, locale);
      await page.goto(`/atlas/fragrance/${id}`);
      const pyramid = page.locator(".mo-pyramid");
      await pyramid.scrollIntoViewIfNeeded();
      await expect(pyramid).toHaveAttribute("data-mo", "in");
      expect(await animation(pyramid.locator(".mo-band").first())).toBe("mo-grow");
      await hold(page, 1500);
    });

    test("Journal ink", async ({ page }) => {
      await setup(page, locale);
      await page.goto(`/journal?batch=${id}`);
      const note = page.getByLabel(copy.journal.page.note, { exact: true });
      await note.fill(locale === "ar" ? "افتتاحية أكثر نعومة." : "A softer opening.");
      await page.getByRole("button", { name: copy.journal.page.save, exact: true }).scrollIntoViewIfNeeded();
      await hold(page, 450);
      await page.getByRole("button", { name: copy.journal.page.save, exact: true }).click();
      await expect(note).toHaveAttribute("data-drying", "");
      await hold(page, 1400);
    });

    test("empty flacon", async ({ page }) => {
      await setup(page, locale, { empty: true, frame: ".kx-empty-flacon" });
      await page.goto("/journal");
      const flacon = page.locator(".kx-empty-flacon");
      await expect(flacon).toBeInViewport();
      expect(await animation(flacon.locator(".kx-empty-flacon-fill"))).toBe("mo-fill-up");
      await hold(page, 1800);
    });

    test("daily Journal halo", async ({ page }) => {
      await setup(page, locale, { frame: "[data-breath]" });
      await page.goto("/journal");
      const card = page.locator("[data-breath]");
      await expect(card).toBeInViewport({ timeout: 15_000 });
      expect(await animation(card, "::after")).toBe("mo-today-breath");
      await hold(page, 2500);
    });

    test("Pour Along meniscus", async ({ page }) => {
      await setup(page, locale);
      await page.goto("/app/bench");
      await page.getByRole("checkbox", { name: copy.bench.prepare.confirm }).check();
      const next = page.getByRole("button", { name: copy.bench.next, exact: true });
      await next.click();
      await next.click();
      const oil = page.getByLabel(copy.bench.oil.actual);
      const scale = page.getByRole("meter");
      await scale.scrollIntoViewIfNeeded();
      await hold(page, 350);
      for (const reading of ["12", "20", "23.75"]) {
        await oil.fill(reading);
        await scale.scrollIntoViewIfNeeded();
        await hold(page, 320);
      }
      await expect(scale.locator("[data-state]")).toHaveAttribute("data-state", "ok");
      await hold(page);
    });
  });
}
