import { test, expect } from "@playwright/test";
import { openPublicMenu } from "./helpers.js";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";

// Motion M5, the public site: Pricing, the guides index and the shop speak the
// app's language (M1 answer, M3 hold), not only the reveals they had. Against
// the production build, no sign-in.
test.use({ serviceWorkers: "block" });

const motion = (page) => page.addInitScript(() => localStorage.setItem("kyphira.flag.motion", "1"));
const tabs = (page, m = en) => page.getByRole("group", { name: m.site.guides.tabs.label });
const rule = (page) => page.locator('[data-mo-ind="guides"]');
const shift = (page) => rule(page).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

test("guides: one rule under the open tab slides to the other, and the panel settles in only after a switch", async ({ page }) => {
  await motion(page);
  await page.goto("/library");
  await expect(rule(page)).toHaveCount(1);
  expect(await shift(page)).toBe(0);
  // The page opening is not a switch: nothing settles.
  await expect(page.locator(".kx-settle")).toHaveCount(0);
  const glossary = tabs(page).getByRole("button", { name: en.site.guides.tabs.glossary });
  await glossary.click();
  await expect(glossary).toHaveAttribute("aria-pressed", "true");
  const w = await tabs(page).getByRole("button").first().evaluate((el) => el.getBoundingClientRect().width);
  await expect.poll(() => shift(page)).toBeCloseTo(w, 0); // one tab's width toward the end edge
  const transition = await rule(page).evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(transition).toContain("0.25s");
  await expect(page.getByRole("heading", { name: en.site.guides.tabs.glossary })).toBeAttached();
  expect(await page.locator(".kx-settle").count()).toBeGreaterThan(0);
});

test("guides in Arabic: the rule slides toward the left", async ({ page }) => {
  await motion(page);
  await page.goto("/ar/library");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await tabs(page, ar).getByRole("button", { name: ar.site.guides.tabs.glossary }).click();
  await expect.poll(() => shift(page)).toBeLessThan(-10);
});

// The guides a search drops leave a gap; the ones it keeps slide up into it.
// "clothing" keeps 7 of the 12 Wearing parts, not the first two.
const search = (page) => page.getByRole("searchbox", { name: en.site.guides.search });
const record = (page) => page.evaluate(() => {
  window.__slid = 0;
  const tick = () => { window.__slid = Math.max(window.__slid, document.getAnimations().filter((a) => a.effect?.target?.hasAttribute?.("data-flip")).length); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});

test("guides: a search that keeps some parts slides them to their new places", async ({ page }) => {
  await motion(page);
  // Only rows on screen move: a screen tall enough to hold the Wearing parts under the search field.
  await page.setViewportSize({ width: page.viewportSize().width, height: 3200 });
  await page.goto("/library");
  await expect(page.locator("[data-flip]").first()).toBeVisible();
  await record(page);
  await search(page).fill("clothing");
  await expect(page.locator('[data-flip="where-to-spray"]')).toBeVisible();
  await expect(page.locator('[data-flip="skin-preparation"]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__slid)).toBeGreaterThan(0);
});

test("reduced motion: the guides rule jumps and nothing slides", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await motion(page);
  await page.goto("/library");
  expect(await rule(page).evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
  await record(page);
  await search(page).fill("clothing");
  await expect(page.locator('[data-flip="skin-preparation"]')).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.__slid)).toBe(0);
});

test("pricing: the plan links answer a press", async ({ page }) => {
  await motion(page);
  await page.goto("/pricing");
  const links = page.locator("a.mo-press");
  await expect(links).toHaveCount(2);
  const link = links.first();
  // Only the press is under test: releasing is a tap on phones, and following it left the context hanging.
  await link.evaluate((el) => el.addEventListener("click", (e) => e.preventDefault()));
  await link.scrollIntoViewIfNeeded();
  const box = await link.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(() => link.evaluate((el) => getComputedStyle(el).scale)).toBe("0.985");
  await page.mouse.up();
});

test("shop: loading keeps the shape of the products, and the cart count settles when it changes", async ({ page }) => {
  await motion(page);
  await page.addInitScript(() => localStorage.setItem("kyphira.flag.shop", "1"));
  const product = { id: "p2", slug: "kit", name: { en: "Blending kit", ar: "طقم الخلط" }, description: { en: "Beaker.", ar: "كوب." }, image: null, price: 650, variants: [] };
  await page.route("**/api/shop", async (route) => {
    await new Promise((r) => setTimeout(r, 800));
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ products: [product] }) });
  });
  await page.goto("/shop");
  const skeleton = page.locator("[data-skeleton]");
  await expect(skeleton).toBeVisible();
  await expect(skeleton).toHaveAttribute("role", "status");
  await expect(skeleton).toContainText(en.shop.loading);
  const add = page.getByRole("article").getByRole("button", { name: /Add to cart/ });
  await expect(skeleton).toHaveCount(0);
  await add.click();
  await expect(page.getByRole("article").getByRole("button").locator(".kx-settle")).toHaveText(en.shop.added);
  await page.getByRole("article").getByRole("button").click();
  const vp = page.viewportSize();
  if (vp.width < 1024) {
    // The phone bar's count is keyed by the count: a new element that settles in.
    await expect(page.locator('[data-cart-count="2"]')).toHaveClass(/kx-settle/);
  }
});

// Phase 1: home room tiles answer hover and keyboard focus alike.
const tile = (page) => page.locator(".k-room-tile").first();
const tileState = (page) =>
  tile(page).evaluate((el) => {
    const after = getComputedStyle(el.querySelector(".k-room-name"), "::after");
    return {
      scale: getComputedStyle(el.querySelector(".k-photo img")).scale,
      drawn: after.content !== "none" && new DOMMatrix(after.transform).a === 1,
      origin: after.transformOrigin.split(" ")[0],
      width: el.querySelector(".k-room-name").getBoundingClientRect().width,
    };
  });

for (const [path, dir] of [
  ["/", "ltr"],
  ["/ar", "rtl"],
]) {
  test(`room tiles (${dir}): the photo moves in and the rule draws on hover and on keyboard focus`, async ({
    page,
  }) => {
    await motion(page);
    await page.goto(path);
    await tile(page).scrollIntoViewIfNeeded();
    expect(await tileState(page)).toMatchObject({
      scale: "none",
      drawn: false,
    });
    const canHover = await page.evaluate(
      () => matchMedia("(hover: hover)").matches,
    );
    if (canHover) {
      await tile(page).hover();
      await expect.poll(async () => (await tileState(page)).drawn).toBe(true);
      await expect.poll(async () => (await tileState(page)).scale).toBe("1.03");
      const s = await tileState(page);
      expect(parseFloat(s.origin)).toBeCloseTo(dir === "rtl" ? s.width : 0, 0); // draws from the start edge
      await page.mouse.move(0, 0);
      await expect.poll(async () => (await tileState(page)).drawn).toBe(false);
    } // touch screens have no hover: only focus answers there
    await tile(page).focus(); // focus() from script counts as keyboard focus for :focus-visible
    await expect.poll(async () => (await tileState(page)).drawn).toBe(true);
    await expect.poll(async () => (await tileState(page)).scale).toBe("1.03");
  });
}

for (const [name, opts, level] of [
  ["reduced motion", { reducedMotion: "reduce" }, null],
  ["Calm", {}, "calm"],
]) {
  test(`room tiles stay still under ${name}`, async ({ browser }) => {
    const page = await browser.newPage(opts);
    await motion(page);
    if (level)
      await page.addInitScript(
        (l) => localStorage.setItem("kyphira.motion", l),
        level,
      );
    await page.goto("/");
    await tile(page).hover();
    expect(await tileState(page)).toMatchObject({
      scale: "none",
      drawn: false,
    });
    await page.close();
  });
}

for (const [locale, path, origin] of [["en", "/library", "0px"], ["ar", "/ar/library", "24px"]]) {
  test(`navigation underline follows ${locale} reading direction and responds to reduced motion`, async ({ page }, testInfo) => {
    await motion(page);
    await page.goto(path);
    await openPublicMenu(page);
    const link = page.locator(".k-public-rail a:not([aria-current])").first();
    await expect(link).toBeVisible();
    const underline = () => link.evaluate(el => {
      const style = getComputedStyle(el, "::before");
      return {
        origin: style.transformOrigin.split(" ")[0],
        duration: parseFloat(style.transitionDuration),
        scale: new DOMMatrix(style.transform).a,
      };
    });
    expect(await underline()).toMatchObject({ origin, duration: 0.15, scale: 0 });
    await page.keyboard.press("Tab");
    await link.focus();
    await expect.poll(async () => (await underline()).scale).toBe(1);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath(`rail-${locale}.png`) });
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await underline()).toMatchObject({ duration: 0, scale: 1 });
  });
}

for (const [lang, path, advance] of [["en", "/", "4px"], ["ar", "/ar", "-4px"]]) {
  test(`home ${lang}: type, receipt, editorial rules and keyboard feedback`, async ({ page }, info) => {
    await motion(page);
    await page.addInitScript(() => {
      window.headline = [];
      document.addEventListener("animationstart", event => {
        if (event.animationName === "k-set-type" && event.target.closest("h1")) {
          window.headline.push(getComputedStyle(event.target).animationDelay);
        }
      });
    });
    await page.goto(path);
    await expect(page.locator("#intro")).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => window.headline.sort())).toEqual(["0.12s", "0.18s", "0.24s"]);
    await expect(page.locator("html")).not.toHaveAttribute("data-intro", "");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath(`home-${lang}.png`) });
    const rule = page.locator(".k-guide-rule");
    await expect(rule).toHaveAttribute("data-mo", "hidden");
    await page.locator("[data-home-bench]").scrollIntoViewIfNeeded();
    await expect(page.locator(".k-demo-rule")).toHaveCSS("height", "1px");
    await rule.scrollIntoViewIfNeeded();
    await expect(rule).toHaveAttribute("data-mo", "in");
    const guide = page.locator(".k-guide-rows a").first();
    await page.keyboard.press("Tab");
    await guide.focus();
    await expect(guide.locator(".k-guide-arrow")).toHaveCSS("translate", advance);
    const summary = page.locator(".k-public-faq summary").first();
    await summary.focus();
    await page.keyboard.press("Enter");
    const answer = page.locator(".k-public-faq details[open] p");
    await expect(answer).toHaveCSS("animation-name", "k-set-type");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(answer).toHaveCSS("animation-name", "none");
    await expect(summary.locator("span")).toHaveCSS("transition-duration", "0s");
    await expect(rule).toHaveCSS("animation-name", "none");
    await page.keyboard.press("Enter");
    await expect(answer).toHaveCount(0);
  });
}

for (const [locale, path] of [["en", "/library"], ["ar", "/ar/library"]]) {
  test(`room feedback: Library reading rule starts at the text edge in ${locale}`, async ({ page }) => {
    await motion(page);
    await page.goto(path);
    const chapter = page.locator(".k-reading-link").first();
    await page.keyboard.press("Tab");
    await chapter.focus();
    const rule = () => chapter.evaluate(el => {
      const style = getComputedStyle(el, "::after");
      return [new DOMMatrix(style.transform).a, parseFloat(style.transformOrigin) / parseFloat(style.width)];
    });
    await expect.poll(rule).toEqual([1, locale === "ar" ? 1 : 0]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator(".k-reading-link").nth(1).focus();
    await page.mouse.move(0, 0);
    expect((await rule())[0]).toBe(0);
  });
}
