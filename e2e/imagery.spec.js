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
  await expect(page.locator('[data-stage="rooms"] img[src*="kitchen-"]')).toHaveCount(6);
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

test("the three method steps have distinct, lazy photos", async ({ page }) => {
  await page.goto("/");
  const steps = page.locator(".k-public-steps");
  for (const name of ["weigh", "pour", "rest"]) {
    const photo = steps.locator(`img[src$="kitchen-step-${name}.jpg"]`);
    await photo.scrollIntoViewIfNeeded();
    await expectDecoded(photo);
    await expect(photo).toHaveAttribute("loading", "lazy");
  }
});

test("a guide uses its own photograph in English and Arabic", async ({ page }) => {
  for (const prefix of ["", "/ar"]) {
    await page.goto(`${prefix}/library/the-calculation`);
    const photo = page.locator('main img[src$="kitchen-guide-receipt.jpg"]');
    await photo.scrollIntoViewIfNeeded();
    await expectDecoded(photo);
  }
});
