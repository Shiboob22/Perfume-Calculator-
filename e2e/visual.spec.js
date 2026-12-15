// Visual regression: every public page in both directions, light and dark.
// Refresh on the same Linux runner and bundled Chromium as CI:
// CI=1 VISUAL=1 npx playwright test e2e/visual.spec.js --update-snapshots
import { test, expect } from "@playwright/test";

test.skip(process.platform !== "linux" || (!!process.env.CI && !process.env.VISUAL), "visual checks run in their Linux CI job");
test.use({ reducedMotion: "reduce", serviceWorkers: "block" });

const PAGES = ["/", "/pricing", "/library", "/library/the-calculation", "/privacy", "/terms", "/no-such-page"];
// Phone covers every page and theme; desktop the three entry pages.
const DESKTOP_ONLY_PAGES = new Set(["/", "/pricing", "/library"]);

// Fonts loaded and the page height equal on two consecutive frames, so a late
// reflow cannot flip the full-page screenshot between two heights.
async function settle(page) {
  await page.evaluate(async () => {
    const images = [...document.images];
    for (const image of images) image.loading = "eager";
    await Promise.allSettled(images.map((image) => image.decode()));
    await document.fonts.ready;
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const height = () => document.documentElement.scrollHeight;
    let last = height();
    for (let tries = 0; tries < 120; tries++) {
      await frame();
      const now = height();
      if (now === last) return;
      last = now;
    }
  });
}

for (const lang of ["en", "ar"]) {
  for (const scheme of ["light", "dark"]) {
    for (const path of PAGES) {
      const url = lang === "ar" ? (path === "/" ? "/ar" : `/ar${path}`) : path;
      test(`${lang} ${scheme} ${path}`, async ({ page }, info) => {
        test.skip(info.project.name === "desktop" && (!DESKTOP_ONLY_PAGES.has(path) || scheme === "dark"), "phone covers it");
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(url, { waitUntil: "networkidle" });
        await settle(page);
        const name = `${lang}-${scheme}-${path === "/" ? "home" : path.slice(1).replace(/\//g, "-")}.png`;
        await expect(page).toHaveScreenshot(name, { fullPage: true, animations: "disabled", maxDiffPixelRatio: 0.01, mask: [page.locator("canvas")] });
      });
    }
  }
}
