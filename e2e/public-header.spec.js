import { expect, test } from "@playwright/test";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";

for (const [path, messages] of [["/", en], ["/ar/", ar]]) {
  test(`${path} keeps public navigation and utilities within the viewport`, async ({ page }, testInfo) => {
    const desktop = testInfo.project.name === "desktop";
    const width = desktop ? 1440 : 320;
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    const header = page.locator(".k-public-header");
    const nav = header.getByRole("navigation", { name: messages.site.nav.main });
    const guides = nav.getByRole("link", { name: messages.site.nav.guides });
    const calculator = nav.getByRole("link", { name: messages.site.nav.calculator, exact: true });
    const journal = nav.getByRole("link", { name: messages.site.nav.journal });
    const signIn = nav.getByRole("link", { name: messages.site.nav.signIn });
    const language = header.getByRole("link", { name: messages.site.nav.language });
    const theme = header.getByRole("button", { name: messages.settings.theme.label });

    const toggle = header.locator("summary");
    const action = nav.getByRole("link", { name: messages.site.nav.openBench, exact: true });
    if (!desktop) {
      await expect(guides).toBeHidden();
      await toggle.click();
      await expect(guides).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(toggle).toBeFocused();
      await expect(guides).toBeHidden();
      await toggle.click();
    }
    for (const control of [guides, calculator, journal, signIn, language, theme, action]) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }

    const navBox = await guides.boundingBox();
    const utilityBox = await theme.boundingBox();
    if (desktop) {
      expect(utilityBox.y).toBeLessThan(navBox.y + navBox.height);
      expect(navBox.y).toBeLessThan(utilityBox.y + utilityBox.height);
    } else {
      expect(utilityBox.y).toBeGreaterThan(navBox.y + navBox.height);
    }

    await expect(calculator).toHaveAttribute("href", path === "/" ? "/bench" : "/ar/bench");
    await theme.click();
    await expect(theme).toHaveAttribute("aria-pressed", "true");
    await guides.click();
    await expect(page).toHaveURL(/library$/);
    if (!desktop) await toggle.click();
    await expect(guides).toHaveAttribute("aria-current", "page");
    await expect(theme).toHaveAttribute("aria-pressed", "true");
    await language.click();
    await expect(page.locator("html")).toHaveAttribute("lang", path === "/" ? "ar" : "en");
  });
}
