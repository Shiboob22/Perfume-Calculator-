import { test, expect } from "@playwright/test";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { GUIDES } from "../src/content/guides.js";
import { BRAND } from "../src/brand.js";

// Console errors (hydration mismatches show up here) fail the page.
function watchErrors(page) {
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test("home: English, left to right, the method in the headline", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(en.site.home.hero[0]);
  await expect(page.getByRole("link", { name: en.site.home.ctaApp }).first()).toHaveAttribute("href", /\/bench/);
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("home: Arabic, right to left", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(ar.site.home.hero[0]);
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

for (const [locale, messages, root] of [["en", en, ""], ["ar", ar, "/ar"]]) {
  test(`${locale} public pages carry both taglines and link to the localized About page`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(root || "/");
    const taglines = page.locator("main .k-identity-lines");
    await expect(taglines.locator('[lang="en"]')).toHaveText(BRAND.identityTagline.en);
    await expect(taglines.locator('[lang="ar"]')).toHaveText(BRAND.identityTagline.ar);
    await expect(page.locator('a[href$="/pricing"]')).toHaveCount(0);
    await page.getByRole("contentinfo").getByRole("link", { name: messages.site.aboutNav }).click();
    await expect(page).toHaveURL(new RegExp(`${root}/about$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages.site.about.title);
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    await expect(page.getByRole("main").getByRole("link", { name: messages.site.home.ctaApp })).toHaveAttribute("href", `${root}/bench?ref=about`);
    expect(errors).toEqual([]);
  });
}

test.describe("About without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("both About addresses serve their localized HTML and alternate links", async ({ page }) => {
    for (const [root, messages] of [["", en], ["/ar", ar]]) {
      const response = await page.goto(`${root}/about`);
      expect(response.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages.site.about.title);
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/about$/);
      await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute("href", /\/ar\/about$/);
    }
  });
});

test("the language link keeps you on the same page", async ({ page }) => {
  await page.goto("/library");
  await page.getByRole("link", { name: en.site.nav.language, exact: true }).first().click();
  await expect(page).toHaveURL(/\/ar\/library$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.site.guides.title);
});

test("guides: search narrows the library", async ({ page }) => {
  await page.goto("/library");
  const all = await page.locator("main article, main li a[href^='/library/']").count();
  await page.getByLabel(en.site.guides.search).fill("bench");
  await expect(page.locator("a[href='/library/at-the-bench']").first()).toBeVisible();
  expect(await page.locator("main a[href^='/library/']").count()).toBeLessThan(Math.max(all, GUIDES.length));
});

test("a guide opens the calculator at its example", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/library/the-calculation");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The calculation");
  const calc = page.getByRole("link", { name: en.site.guides.openCalc });
  await expect(calc).toHaveAttribute("href", "/bench?size=100&unit=ml&conc=25&ref=guide");
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("pricing offers the trial (and the waitlist) in the app", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.getByRole("link", { name: en.plan.trial.start })).toHaveAttribute("href", "/app/account#pro");
  // Pro's prices and the founding offer, USD in English and EGP in Arabic, in the prerendered page too.
  await expect(page.locator("[data-pro-price]")).toContainText("$7 a month, or $59 a year (save 30%)");
  await expect(page.locator("[data-pro-price]")).toContainText(en.site.pricing.payback);
  await expect(page.locator("[data-offer=founding]")).toContainText("$35");
  await page.goto("/ar/pricing");
  await expect(page.locator("[data-pro-price]")).toContainText("1,199");
  await expect(page.locator("[data-offer=founding]")).toContainText("699");
});

test("draft legal pages say so and stay out of search", async ({ page, request }) => {
  for (const path of ["/privacy", "/terms", "/ar/privacy"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  }
  await page.goto("/privacy");
  await expect(page.getByRole("note").first()).toHaveText(en.site.legal.draft);
  // sitemap.xml is an index: the build-time pages and the live recipes.
  const index = await (await request.get("/sitemap.xml")).text();
  expect(index).toContain("<sitemapindex");
  expect(index).toContain("/sitemap-pages.xml");
  expect(index).toContain("/sitemap-recipes.xml");
  const sitemap = await (await request.get("/sitemap-pages.xml")).text();
  expect(sitemap).not.toContain("/privacy");
  expect(sitemap).toContain("/library/the-calculation");
});

test("unknown pages answer 404", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.site.notFound.title);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("public pages are complete HTML", async ({ page }) => {
    await page.goto("/library/the-calculation");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The calculation");
    // The Arabic guides are reviewed (2026-11-19): each English guide names its Arabic edition.
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  });
});
