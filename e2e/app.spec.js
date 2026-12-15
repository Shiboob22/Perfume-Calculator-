import { test, expect } from "@playwright/test";
import en from "../src/i18n/messages/en.js";

test("the app asks you to sign in, and is kept out of search", async ({ page }) => {
  await page.goto("/bench?size=50&unit=ml&conc=20");
  await expect(page.getByRole("heading", { name: en.site.compounding.rooms.bench.name })).toBeVisible();
  await expect(page.getByLabel(en.auth.emailLabel)).toBeVisible();
  await expect(page.getByRole("button", { name: en.auth.continueGoogle })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("the app shell opens offline once it has been visited", async ({ page, context }) => {
  // Playwright's offline emulation makes WebKit's reload throw an internal error;
  // on WebKit this was checked by stopping the server instead (QA_REPORT.md).
  test.skip(test.info().project.use.browserName === "webkit" || /iPhone/.test(test.info().project.use.userAgent || ""), "offline emulation + reload is unsupported in Playwright's WebKit");
  await page.goto("/app");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  // The first visit installs the worker; the next load is controlled by it.
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByLabel(en.auth.emailLabel)).toBeVisible();
  await context.setOffline(false);
});

test("a sign-in link that lands on the home page is handed to the app", async ({ page }) => {
  // The auth client reads the token and clears it from the address as soon
  // as the app starts, so check the address each page opened at instead.
  await page.addInitScript(() => {
    const seen = JSON.parse(sessionStorage.getItem("opened-at") || "[]");
    sessionStorage.setItem("opened-at", JSON.stringify([...seen, location.pathname + location.hash]));
  });
  await page.goto("/#access_token=test&type=magiclink");
  await expect(page).toHaveURL(/\/app/);
  const opened = await page.evaluate(() => JSON.parse(sessionStorage.getItem("opened-at")));
  expect(opened).toContain("/app#access_token=test&type=magiclink");
});
