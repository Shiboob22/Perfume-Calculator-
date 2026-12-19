import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Home scroll motion (flag homemotion, needs home2 and motion; homemotion.css).
// Everything is a function of scroll position: the hero's five planes part,
// Weigh wipes in, Pour fills (pinned on wide screens), the rooms and the
// Library rows arrive, Sell pans, Kyphi pushes in, the close's light comes up.
// Still under Calm, Off and reduced motion; the planes need 768 px and a
// device that is not low power.

async function open(page, { locale = "en", cores = 8, flag = true } = {}) {
  await page.addInitScript(({ cores, flag }) => {
    localStorage.setItem("kyphira.flag.home2", "1");
    localStorage.setItem("kyphira.flag.motion", "1");
    if (flag) localStorage.setItem("kyphira.flag.homemotion", "1");
    localStorage.setItem("kyphira.ambientStopped", "1");
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => cores });
  }, { cores, flag });
  await page.goto(locale === "ar" ? "/ar" : "/", { waitUntil: "load" });
  await expect(page.locator("[data-home2]")).toBeVisible();
}

const animation = (page, sel) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).animationName);
const scrollToEl = (page, sel, offset = 0) => page.evaluate(([s, o]) => {
  const top = document.querySelector(s).getBoundingClientRect().top + scrollY;
  scrollTo(0, Math.max(0, top + o * innerHeight));
}, [sel, offset]);
const clip = (page, sel) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).clipPath);

test.describe("wide screen, full motion", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the hero's planes load after the page and stay out of the accessibility tree", async ({ page }) => {
    await open(page);
    const layers = page.locator(".k2-layers");
    await expect(layers).toHaveAttribute("aria-hidden", "true");
    await expect(layers).toBeVisible();
    await expect(page.locator(".k2-layer img")).toHaveCount(5);
    for (const img of await page.locator(".k2-layer img").all()) await expect(img).toHaveAttribute("alt", "");
    expect(await animation(page, ".k2-layer-city")).toBe("k2m-city");
    expect(await animation(page, ".k2-ground")).toBe("k2m-ground");
    expect(await animation(page, ".k2-pour")).toBe("k2m-pour");
    // The plain photo stays the page's first image.
    await expect(page.locator(".k2-hero > .k2-bg img")).toHaveAttribute("fetchpriority", "high");
  });

  test("the planes part as the hero leaves, the hand and flask as one", async ({ page }) => {
    await open(page);
    const scale = () => page.locator(".k2-pour").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
    expect(await scale()).toBeCloseTo(1, 2);
    await page.evaluate(() => scrollTo(0, innerHeight * 0.5));
    await expect.poll(scale).toBeGreaterThan(1.03);
    // The stream belongs to the hand; it stays in the neck only if both planes sit in the same place.
    const box = (n) => page.locator(`.k2-layer-${n}`).evaluate((el) => JSON.stringify(el.getBoundingClientRect()));
    expect(await box("hand")).toBe(await box("flask"));
    await page.mouse.move(1400, 300);
    expect(await box("hand")).toBe(await box("flask"));
    await page.evaluate(() => scrollTo(0, innerHeight));
    await expect.poll(scale).toBeGreaterThan(1.09);
  });

  test("Weigh wipes in from the start edge, Pour holds the screen while its veil lifts", async ({ page }) => {
    await open(page);
    await scrollToEl(page, '[data-chapter="weigh"]', -0.8);
    await expect.poll(() => clip(page, '[data-chapter="weigh"] .k2-bg img')).toMatch(/^inset\(0px [1-9]/);
    await scrollToEl(page, '[data-chapter="weigh"]', 0);
    await expect.poll(() => clip(page, '[data-chapter="weigh"] .k2-bg img')).toMatch(/^(none|inset\(0(px|%)( 0(px|%))*\))$/);

    const pour = page.locator('[data-chapter="pour"]');
    expect(await pour.evaluate((el) => el.offsetHeight)).toBeGreaterThan(900 * 1.7);
    await expect(pour.locator(".k2-stage")).toHaveCSS("position", "sticky");
    const veil = () => pour.locator(".k2-level").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).f / el.offsetHeight);
    await expect(pour.locator(".k2-level")).toHaveAttribute("aria-hidden", "true");
    await scrollToEl(page, '[data-chapter="pour"]', 0);
    await expect.poll(veil).toBeCloseTo(0, 1);
    await scrollToEl(page, '[data-chapter="pour"]', 0.3);
    await expect.poll(veil).toBeLessThan(-0.3);
    await scrollToEl(page, '[data-chapter="pour"]', 0.6);
    await expect.poll(veil).toBeCloseTo(-1, 1);
    await expect(pour.locator("[data-target]")).toBeVisible();
  });

  test("the rest moves its own way and every word ends whole", async ({ page }) => {
    await open(page);
    expect(await animation(page, ".k-rooms-strip > li")).toBe("k2m-slide");
    expect(await animation(page, "[data-library] ol > li")).toBe("k2m-rise");
    expect(await animation(page, "[data-sell] .k2-bg img")).toBe("k2m-pan");
    expect(await animation(page, "[data-kyphi] .k2-bg img")).toBe("k2m-push");
    expect(await animation(page, "[data-closing] .k2-bg img")).toBe("k2m-light");
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => page.locator("[data-closing] h2").evaluate((el) => getComputedStyle(el.parentElement).opacity)).toBe("1");
  });

  test("Arabic: the wipe starts from the right", async ({ page }) => {
    await open(page, { locale: "ar" });
    await scrollToEl(page, '[data-chapter="weigh"]', -0.8);
    await expect.poll(() => clip(page, '[data-chapter="weigh"] .k2-bg img')).toMatch(/^inset\(0px 0(px|%) 0px [1-9]/);
  });

  for (const locale of ["en", "ar"]) {
    test(`${locale}: no axe violations with the motion on`, async ({ page }) => {
      await open(page, { locale });
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(300);
      await page.evaluate(() => scrollTo(0, 0));
      const { violations } = await new AxeBuilder({ page }).include("[data-home2]").analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    });
  }

  test("low power: no planes, the wipes stay", async ({ page }) => {
    await open(page, { cores: 2 });
    await expect(page.locator(".k2-layers")).toBeHidden();
    expect(await animation(page, '[data-chapter="weigh"] .k2-bg img')).toBe("k2m-wipe");
  });

  test("flag off: nothing moves", async ({ page }) => {
    await open(page, { flag: false });
    await expect(page.locator("[data-homemotion]")).toHaveCount(0);
    await expect(page.locator(".k2-layers")).toHaveCount(0);
    expect(await animation(page, '[data-chapter="weigh"] .k2-bg img')).toBe("none");
  });
});

test.describe("still", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("reduced motion: the still page, Pour not pinned", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await expect(page.locator(".k2-layers")).toBeHidden();
    expect(await animation(page, '[data-chapter="weigh"] .k2-bg img')).toBe("none");
    await expect(page.locator('[data-chapter="pour"] .k2-stage')).toHaveCSS("display", "contents");
  });

  for (const level of ["calm", "off"]) {
    test(`motion ${level}: the still page`, async ({ page }) => {
      await page.addInitScript((l) => localStorage.setItem("kyphira.motion", l), level);
      await open(page);
      await expect(page.locator("html")).toHaveAttribute("data-mo-level", level);
      await expect(page.locator(".k2-layers")).toBeHidden();
      expect(await animation(page, "[data-sell] .k2-bg img")).toBe("none");
    });
  }
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("no planes, Pour not pinned, the wipes run, no sideways scroll at 320 px", async ({ page }) => {
    await open(page);
    await expect(page.locator(".k2-layers")).toBeHidden();
    await expect(page.locator('[data-chapter="pour"] .k2-stage')).toHaveCSS("display", "contents");
    expect(await animation(page, '[data-chapter="pour"] .k2-bg img')).toBe("k2m-fill");
    await page.setViewportSize({ width: 320, height: 720 });
    for (const y of [0, 0.3, 0.6, 1]) {
      await page.evaluate((f) => scrollTo(0, f * document.documentElement.scrollHeight), y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
  });
});
