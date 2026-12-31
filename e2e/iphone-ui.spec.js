import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { BRAND } from "../src/brand.js";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn } from "./helpers.js";

// The iPhone look of the signed-in app on phones (flag "iosui", owner's brief 2026-12-21):
// frosted header and bottom bar, a large title that moves into the header, rounded grouped
// surfaces, sheets with a grabber that close on a drag, and iOS-sized fields. Wide screens
// and the flag off keep the old look.
test.use({ serviceWorkers: "block" });

const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 0 };
const msgs = { en, ar };
const PERFUMES = Array.from({ length: 14 }, (_, i) => ({ id: `p${i}`, name: `Brand ${i} — Scent ${i}`, brand: `Brand ${i}`, tier: "fresh", year: 2010 + i, rating: 4, rating_count: 100 + i }));

async function open(page, { locale = "en", path = "/app/search", theme = "light", flag = true } = {}) {
  await page.addInitScript(([th, on, lang]) => {
    localStorage.setItem("kyphira.renameNoticeDismissed", "1");
    localStorage.setItem("theme", th);
    if (lang === "ar") localStorage.setItem("sh-locale", "ar");
    if (on) localStorage.setItem("kyphira.flag.iosui", "1");
  }, [theme, flag, locale]);
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await signIn(page);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z", sells: false, currency: "EGP", bench_tour_at: "2026-10-01T00:00:00Z" }]);
    return json(route, PERFUMES);
  });
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/me") return json(route, PRO);
    if (url.pathname === "/api/search") return json(route, { results: PERFUMES, items: PERFUMES });
    if (url.pathname === "/api/batches") return json(route, { batches: [] });
    return json(route, {});
  });
  await page.goto(path);
}

const css = (page, selector, prop) => page.locator(selector).first().evaluate((el, p) => getComputedStyle(el)[p], prop);

test.describe("phones", () => {
  test.skip(({ isMobile }) => !isMobile, "phone layout");

  for (const locale of ["en", "ar"]) {
    const m = msgs[locale];

    test(`${locale}: safe areas, a frosted sticky header and bottom bar, rounded surfaces`, async ({ page }) => {
      await open(page, { locale });
      await expect(page.locator("html")).toHaveAttribute("data-ios", "");
      // The notch and home indicator are reachable (the insets read 0 without viewport-fit=cover).
      await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", /\S/);

      const bar = page.getByRole("navigation", { name: m.app.barLabel });
      await expect(bar).toBeVisible();
      expect(await css(page, "[data-mo-chrome=bar]", "backdropFilter")).toContain("blur");
      expect(await css(page, "[data-mo-chrome=header]", "position")).toBe("sticky");
      // The byline leaves the phone header; the logo, tagline and plan badge stay.
      await expect(page.locator("[data-mo-chrome=header] .kyphira-lockup-caption")).toHaveText(BRAND.identityTagline[locale]);
      await expect(page.locator("[data-mo-chrome=header] .kyphira-lockup-caption")).toBeVisible();
      await expect(page.locator("[data-mo-chrome=header] .kyphira-lockup-credit")).toBeHidden();
      // The current room is the accent colour, not a filled plate.
      const current = bar.locator("[aria-current=page]").first();
      await expect(current).toBeVisible();
      const accent = await page.evaluate(() => {
        const probe = document.createElement("i"); probe.style.color = "var(--c-action-text)"; document.body.appendChild(probe);
        const c = getComputedStyle(probe).color; probe.remove(); return c;
      });
      await expect.poll(() => current.evaluate((el) => getComputedStyle(el).color)).toBe(accent);
      // Rounded surfaces on phones.
      expect(await css(page, "#search-input", "borderTopLeftRadius")).toBe("12px");
    });

    test(`${locale}: Search is a large title, a rounded field and rows; the title moves into the header on scroll`, async ({ page }) => {
      await open(page, { locale });
      const label = page.locator("label[for=search-input]");
      await expect(label).toBeVisible();
      expect(parseFloat(await css(page, "label[for=search-input]", "fontSize"))).toBeGreaterThanOrEqual(32);
      // 16 px or more: iOS does not zoom the page when the field takes focus.
      expect(parseFloat(await css(page, "#search-input", "fontSize"))).toBeGreaterThanOrEqual(16);
      const slot = page.locator("[data-ios-title]");
      await expect(slot).toHaveText(m.search.label);
      const tagline = page.locator("[data-mo-chrome=header] .kyphira-lockup-caption");
      await expect(slot).not.toHaveAttribute("data-on", "");
      await expect(tagline).toHaveCSS("opacity", "1");
      await page.evaluate(() => window.scrollTo(0, 600));
      await expect(slot).toHaveAttribute("data-on", "");
      await expect(tagline).toHaveCSS("opacity", "0"); // the title takes its place
      const logo = page.locator("[data-mo-chrome=header] .kyphira-logo");
      await expect(logo).toHaveCSS("width", "29px"); // only the symbol, cropped, not scaled down
      await expect(logo).toHaveCSS("height", "26px");
      expect(await slot.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true); // so the title shows in full
      // On the narrowest phone the title still keeps clear of the logo and the plan badge.
      await page.setViewportSize({ width: 320, height: 740 });
      const [title, ...sides] = await Promise.all([slot, logo, page.locator("[data-mo-chrome=header] button").first()].map((l) => l.boundingBox()));
      expect(title.width).toBeGreaterThan(30);
      for (const side of sides) expect(side.x + side.width <= title.x || title.x + title.width <= side.x).toBe(true);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(slot).not.toHaveAttribute("data-on", "");
      await expect(tagline).toHaveCSS("opacity", "1");
      await expect.poll(async () => (await logo.boundingBox()).width).toBeGreaterThan(85); // the whole logo is back
    });

    test(`${locale}: More is a rounded sheet with a grabber; dragging it down closes it`, async ({ page }) => {
      await open(page, { locale });
      await page.getByRole("navigation", { name: m.app.barLabel }).getByRole("button", { name: m.app.more }).click();
      const sheet = page.getByRole("dialog", { name: m.app.more });
      await expect(sheet).toBeVisible();
      const grab = sheet.locator("[data-ios-grab]");
      await expect(grab).toBeVisible();
      expect(await css(page, ".kx-sheet", "borderTopLeftRadius")).toBe("18px");
      const box = await grab.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + 8);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 8 });
      await page.mouse.up();
      await expect(sheet).toBeHidden();
    });
  }

  for (const theme of ["light", "dark"]) {
    test(`${theme}: axe finds nothing on Search with the look on`, async ({ page }) => {
      await open(page, { theme });
      await expect(page.locator("label[for=search-input]")).toBeVisible();
      // heading-order is left out: Search's section headings (h3) read the same with the flag off.
      const { violations } = await new AxeBuilder({ page }).disableRules(["heading-order"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }

  test("flag off: the app looks as it did", async ({ page }) => {
    await open(page, { flag: false });
    await expect(page.locator("label[for=search-input]")).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-ios", "");
    await expect(page.locator('meta[name="viewport"]')).not.toHaveAttribute("content", /viewport-fit/);
    expect(await css(page, "#search-input", "borderTopLeftRadius")).toBe("2px");
    expect(await css(page, "[data-mo-chrome=header]", "position")).not.toBe("sticky");
  });
});

test.describe("wide screens", () => {
  test.skip(({ isMobile }) => isMobile, "wide screens");

  test("the flag changes nothing from 768 px up: 2 px corners, no grabber, a plain header", async ({ page }) => {
    await open(page);
    await expect(page.locator("label[for=search-input]")).toBeVisible();
    expect(await css(page, "#search-input", "borderTopLeftRadius")).toBe("2px");
    expect(await css(page, "[data-mo-chrome=header]", "position")).not.toBe("sticky");
    await expect(page.locator("[data-ios-title]")).toBeHidden();
  });
});
