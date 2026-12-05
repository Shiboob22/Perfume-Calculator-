import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

// Two beats of the home scroll scene (src/site/compounding/Beats.jsx):
// Origin and Ninety days, behind the `compounding` flag.
const flags = (page) =>
  page.addInitScript(() => {
    for (const n of ["motion", "compounding", "imagery"]) localStorage.setItem(`kyphira.flag.${n}`, "1");
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
  });

const opacities = (page) => page.locator(".nd-note").evaluateAll((els) => els.map((e) => +getComputedStyle(e).opacity));

test("Ninety days: scroll is time, one note at a time, the last at the foot", async ({ page }) => {
  await flags(page);
  await page.goto("/");
  const nd = page.locator('[data-stage="days"]');
  await expect(nd.locator(".nd-note")).toHaveCount(5);
  const at = (f) => nd.evaluate((el, f) => { const top = el.getBoundingClientRect().top + scrollY; scrollTo(0, top + (el.offsetHeight - innerHeight) * f); }, f);
  await at(0.98);
  await expect.poll(async () => (await opacities(page)).at(-1)).toBeGreaterThan(0.9);
  expect((await opacities(page)).filter((o) => o > 0.5)).toHaveLength(1);
  // The kyphi band's text lives in Origin while the scene is on: one heading, not two.
  await expect(page.getByRole("heading", { name: /kyphi/i })).toHaveCount(1);
});

test("reduced motion: both beats are plain blocks, every line readable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await flags(page);
  await page.goto("/ar");
  await page.locator('[data-stage="days"]').scrollIntoViewIfNeeded();
  expect(await opacities(page)).toEqual([1, 1, 1, 1, 1]);
  // The bottle at rest: the label written in full, the cap closed.
  expect(await page.locator(".nd-line").evaluateAll((els) => els.map((e) => getComputedStyle(e).clipPath))).toEqual(Array(5).fill("none"));
  expect(await page.locator(".nd-lift").evaluateAll((els) => els.every((e) => getComputedStyle(e).transform === "none"))).toBe(true);
  const origin = page.locator('[data-stage="origin"]');
  await expect(origin.locator(".og-a")).toBeVisible();
  await expect(origin.locator(".og-b")).toBeVisible();
  expect(await origin.evaluate((el) => el.offsetHeight)).toBeLessThan(await page.evaluate(() => innerHeight * 1.6));
});
