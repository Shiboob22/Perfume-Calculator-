import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

async function expectDecoded(image) {
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
}

test("the rebranded homepage shows the pour photograph in both languages", async ({ page }) => {
  for (const path of ["/", "/ar"]) {
    await page.goto(path);
    const photo = page.locator('main img[src$="kitchen-pour.jpg"]').first();
    await expectDecoded(photo);
    await expect(photo).toHaveAttribute("loading", "eager");
    await expect(photo).toHaveAttribute("alt", "");
    await expect(photo.locator("..").locator('source[type="image/avif"]')).toHaveCount(1);
  }
});

test("the alternate home scene gives each room its own photo placement", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kyphira.flag.compounding", "1"));
  await page.goto("/");
  await expectDecoded(page.locator('[data-stage="reading"] img[src$="kitchen-pour.jpg"]'));
  // One photo per open room (the rooms on depend on the build's flags).
  const tiles = await page.locator('[data-stage="rooms"] #rooms li').count();
  const srcs = await page.locator('[data-stage="rooms"] img[src*="kitchen-"]').evaluateAll((els) => els.map((el) => el.getAttribute("src")));
  expect(srcs).toHaveLength(tiles);
  expect(new Set(srcs).size).toBe(tiles);
});

test("the library uses a lazy still in reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/library");
  const image = page.locator('main img[src$="kitchen-library.jpg"]');
  await image.scrollIntoViewIfNeeded();
  await expectDecoded(image);
  await expect(image).toHaveAttribute("loading", "lazy");
  await expect(page.locator("main video")).toHaveCount(0);
});

// The method steps left the home page (web enhancements, phase 3: the hero says it); the rooms carry the photos.
test("the room tiles have distinct, lazy photos over a drawn placeholder", async ({ page }) => {
  await page.goto("/");
  const photos = page.locator("#rooms img");
  const n = await photos.count();
  expect(n).toBeGreaterThanOrEqual(3);
  for (let i = 0; i < n; i++) {
    const photo = photos.nth(i);
    await photo.scrollIntoViewIfNeeded();
    await expectDecoded(photo);
    await expect(photo).toHaveAttribute("loading", "lazy");
    await expect(photo.locator("..")).toHaveClass(/k-photo/);
  }
  // Before it loads, the box shows the drawn level and ticks, never a blank panel.
  const bg = await page.locator("#rooms picture").first().evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).toContain("repeating-linear-gradient");
});

test("a guide uses its own photograph in English and Arabic", async ({ page }) => {
  for (const prefix of ["", "/ar"]) {
    await page.goto(`${prefix}/library/the-calculation`);
    const photo = page.locator('main img[src$="kitchen-guide-receipt.jpg"]');
    await photo.scrollIntoViewIfNeeded();
    await expectDecoded(photo);
  }
});
