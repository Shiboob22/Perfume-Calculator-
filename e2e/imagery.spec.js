import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

// The brand photographs and films (src/site/Imagery.jsx), behind the
// `imagery` device flag, against the production build.
const flags = (page, names = ["imagery", "compounding"]) =>
  page.addInitScript((list) => {
    for (const n of list) localStorage.setItem(`kyphira.flag.${n}`, "1");
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
  }, names);

test("flag off: no photos or films on the home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator('picture source[type="image/avif"]')).toHaveCount(0);
  await expect(page.locator("video")).toHaveCount(0);
});

test("the alternate landing scene uses illustrations even with the imagery flag on", async ({ page }) => {
  await flags(page);
  await page.goto("/");
  await expect(page.locator("[data-compounding]")).toBeVisible();
  await expect(page.locator('[data-stage="reading"] h1')).toBeVisible();
  await expect(page.locator('main picture, main video')).toHaveCount(0);
});

test("films: nothing loads off screen; near the screen it plays and can be paused", async ({ page }) => {
  await flags(page);
  await page.goto("/library");
  await expect(page.locator("video")).toHaveCount(0);
  const film = page.locator('[data-film="perfumery"]');
  await film.scrollIntoViewIfNeeded();
  const video = page.locator("main video");
  await expect(video).toHaveCount(1);
  await expect.poll(() => video.evaluate((v) => !v.paused)).toBe(true);
  await page.locator("main").getByRole("button", { name: "Pause the film" }).click();
  await expect.poll(() => video.evaluate((v) => v.paused)).toBe(true);
  await expect(film.getByRole("button", { name: "Play the film" })).toBeVisible();
});

test("reduced motion: films show only the still poster", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await flags(page);
  await page.goto("/library");
  await page.locator('[data-film="perfumery"]').scrollIntoViewIfNeeded();
  await expect(page.locator('main img[src$="perfumery-poster.avif"]')).toHaveCount(1);
  await expect(page.locator("video")).toHaveCount(0);
});
