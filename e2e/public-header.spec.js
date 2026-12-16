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
    const calculator = nav.getByRole("link", { name: messages.site.nav.calculator });
    const journal = nav.getByRole("link", { name: messages.site.nav.journal });
    const signIn = nav.getByRole("link", { name: messages.site.nav.signIn });
    const language = header.getByRole("link", { name: messages.site.nav.language });
    const theme = header.getByRole("button", { name: messages.settings.theme.label });

    for (const control of [guides, calculator, journal, signIn, language, theme]) {
      // Phones scroll the link row sideways: a link past the edge is reached by scrolling it.
      await control.scrollIntoViewIfNeeded();
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }

    const navBox = await nav.boundingBox();
    const utilityBox = await theme.boundingBox();
    if (desktop) {
      expect(utilityBox.y).toBeLessThan(navBox.y + navBox.height);
      expect(navBox.y).toBeLessThan(utilityBox.y + utilityBox.height);
    } else {
      expect(utilityBox.y + utilityBox.height).toBeLessThan(navBox.y);
    }

    // One row of links on every width, and the header never taller than two rows of controls.
    const header_ = await header.boundingBox();
    expect(header_.height).toBeLessThanOrEqual(desktop ? 80 : 130);
    const tops = new Set(await nav.getByRole("link").evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top))));
    expect(tops.size).toBe(1);

    await expect(calculator).toHaveAttribute("href", path === "/" ? "/bench" : "/ar/bench");
    await theme.click();
    await expect(theme).toHaveAttribute("aria-pressed", "true");
    await guides.click();
    await expect(guides).toHaveAttribute("aria-current", "page");
    await expect(theme).toHaveAttribute("aria-pressed", "true");
    await language.click();
    await expect(page.locator("html")).toHaveAttribute("lang", path === "/" ? "ar" : "en");
  });
}
