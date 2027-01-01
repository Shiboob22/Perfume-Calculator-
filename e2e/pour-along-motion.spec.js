import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { USER, json, signIn } from "./helpers.js";

// Motion on the way from the Bench to a logged batch: Pour along opens at once
// and at its top, no button moves while it is pressed or held, the mix timer
// fills, and the logged bottle is filed into the Journal.
test.use({ serviceWorkers: "block" });

const msgs = { en, ar };
// Where it sits on the page, whatever the scroll (filling a field scrolls it into view).
const place = (loc) => loc.evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));

async function openBench(page, { locale = "en", level = "full", theme = null } = {}) {
  await signIn(page);
  await page.addInitScript(({ locale, level, theme }) => {
    localStorage.setItem("sh-locale", locale);
    localStorage.setItem("kyphira.flag.motion", "1");
    localStorage.setItem("kyphira.motion", level);
    if (theme) localStorage.setItem("theme", theme);
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 }); // not a low-power device
    window.__vt = [];
    window.__sig = [];
    const start = document.startViewTransition?.bind(document);
    if (start) document.startViewTransition = (cb) => {
      const rec = { nav: document.documentElement.getAttribute("data-mo-nav"), at: performance.now(), held: null };
      window.__vt.push(rec);
      const t = start(cb);
      t.updateCallbackDone.then(() => { rec.held = performance.now() - rec.at; });
      return t;
    };
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1 && n.hasAttribute("data-mo-signature")) {
        window.__sig.push(n.textContent);
        const [bottle, label] = [...n.children].map((el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; });
        window.__labelOff = Math.abs(bottle - label);
      }
    }).observe(document, { childList: true, subtree: true });
  }, { locale, level, theme });
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname.endsWith("/auth/v1/user")) return json(route, USER);
    if (pathname.endsWith("/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, onboarded_at: "2026-10-01T00:00:00Z" }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    if (pathname === "/api/me") return json(route, { plan: "free", name: "Free", features: [], batchCap: 25, journalWindow: 3, batchesUsed: 0 });
    if (pathname === "/api/batches" && req.method() === "POST") return json(route, { batch: { ...req.postDataJSON(), batch_no: 1 } }, 201);
    if (pathname === "/api/batches") return json(route, { batches: [] });
    return json(route, {});
  });
  await page.goto(locale === "ar" ? "/ar/bench" : "/bench");
  await expect(page.locator("#calc-size")).toHaveValue("50");
}

async function toOil(page, m) {
  const next = page.getByRole("button", { name: m.bench.next, exact: true });
  await page.locator("[data-pour-along]").click();
  await page.getByRole("checkbox", { name: m.bench.prepare.confirm }).check();
  await next.click();
  await next.click();
  await expect(page.locator("#bench-pour-0")).toBeVisible();
  return next;
}

for (const reduced of [false, true]) {
  test(`Pour along opens at its top${reduced ? " with reduced motion" : ", at once, deeper into the Bench, and back out"}`, async ({ page }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
    await openBench(page);
    // Twice: the first opening can also load the screen's code.
    for (let n = 0; n < 2; n++) {
      const pour = page.locator("[data-pour-along]");
      await pour.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 200));
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
      await page.evaluate(() => { window.__vt.length = 0; });
      await pour.click();
      const title = page.getByRole("heading", { level: 1, name: en.bench.prepare.title });
      await expect(title).toBeInViewport();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      if (!reduced) {
        // A page that never reports itself is let go after 1 s (src/motion/nav.js): that was the freeze.
        await expect.poll(() => page.evaluate(() => window.__vt[0]?.held ?? null)).not.toBeNull();
        const [open] = await page.evaluate(() => window.__vt);
        expect(open.nav).toBe("forward");
        expect(open.held).toBeLessThan(700);
      } else expect(await page.evaluate(() => window.__vt)).toEqual([]);
      await page.getByRole("button", { name: en.bench.exit }).click();
      await expect(page.locator("[data-pour-along]")).toBeVisible();
      if (!reduced) expect(await page.evaluate(() => window.__vt.at(-1).nav)).toBe("back");
    }
  });
}

for (const locale of ["en", "ar"]) {
  const m = msgs[locale];

  test(`${locale}: holding to pour keeps pouring, and the button stays under the finger`, async ({ page }) => {
    await openBench(page, { locale });
    const next = await toOil(page, m);
    for (const [field, target] of [["#bench-pour-0", 8.7], ["#bench-alcohol", 32.4]]) {
      const hold = page.getByRole("button", { name: m.bench.pour.hold, exact: true });
      await hold.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 400));
      const at = await place(hold);
      const box = await hold.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      // The first drop brings its messages; a button that moved away would stop here.
      await expect.poll(async () => Number(await page.locator(field).inputValue())).toBeGreaterThan(target / 5);
      await page.mouse.up();
      // Every state of the pour, from nothing to too much.
      for (const grams of ["", String(target / 2), String(target), String(target * 1.1)]) {
        await page.locator(field).fill(grams);
        expect(Math.abs((await place(hold)) - at), `${field} at "${grams}"`).toBeLessThanOrEqual(1);
      }
      await page.locator(field).fill(String(target));
      await next.click();
    }
  });

  test(`${locale}: logging moves nothing, files the bottle and puts the Journal in reach`, async ({ page }) => {
    await openBench(page, { locale });
    const next = await toOil(page, m);
    await page.locator("#bench-pour-0").fill("8.70");
    await next.click();
    await page.locator("#bench-alcohol").fill("32.40");
    await next.click(); // mix
    await next.click(); // check
    await next.click(); // label and log
    await page.locator("#bench-name").fill("Oud Nights");
    const log = page.getByRole("button", { name: m.bench.label.log, exact: true });
    await log.scrollIntoViewIfNeeded();
    const at = await place(log);
    await log.click();
    await expect(page.locator('[data-save-state="saved"]')).toHaveText(m.calc.loggedNo.replace("{no}", "001"));
    expect(Math.abs((await place(log)) - at)).toBeLessThanOrEqual(1);
    await expect.poll(() => page.evaluate(() => window.__sig)).toEqual([m.journal.page.no.replace("{no}", "001")]);
    expect(await page.evaluate(() => window.__labelOff)).toBeLessThan(2); // written on the bottle, in Arabic too
    const door = page.getByRole("button", { name: m.bench.after.journal, exact: true });
    await expect(door).toBeInViewport({ ratio: 1 });
    await expect(next).toHaveCount(0);
    await expect(page.locator("[data-mo-signature]")).toHaveCount(0);
    await door.click();
    await expect(page).toHaveURL(/\/journal\?batch=/);
  });
}

for (const [name, opts, slides] of [["full", {}, true], ["calm, Arabic, dark", { level: "calm", locale: "ar", theme: "dark" }, false]]) {
  test(`the mix timer fills from the start edge (${name})`, async ({ page }) => {
    await page.clock.install();
    await openBench(page, opts);
    const m = msgs[opts.locale ?? "en"];
    const next = await toOil(page, m);
    await page.locator("#bench-pour-0").fill("8.70");
    await next.click();
    await page.locator("#bench-alcohol").fill("32.40");
    await next.click();
    const level = page.locator("[data-mix-level]");
    await expect(level).toHaveCount(0);
    const mix = () => level.evaluate((el) => Number(el.style.getPropertyValue("--mix")));
    await page.getByRole("button", { name: m.bench.mix.timer }).click();
    await expect(level).toHaveCount(1);
    for (let s = 0; s < 30; s++) await page.clock.runFor(1000);
    const button = page.getByRole("button", { name: m.bench.mix.running.replace("{s}", "30") });
    await expect(button).toBeVisible();
    expect(await mix()).toBeCloseTo(31 / 60, 2);
    await expect(level).toHaveCSS("transition-duration", slides ? "1s" : "0s");
    // From the start edge: the right one in Arabic.
    await expect.poll(async () => {
      const [l, b] = [await level.boundingBox(), await button.boundingBox()];
      return opts.locale === "ar" ? Math.round(b.x + b.width - l.x - l.width) : Math.round(l.x - b.x);
    }).toBeLessThanOrEqual(2);
    expect((await new AxeBuilder({ page }).include("main").analyze()).violations).toEqual([]);
    for (let s = 0; s < 30; s++) await page.clock.runFor(1000);
    await expect(page.getByRole("button", { name: m.bench.mix.done, exact: true })).toBeVisible();
    expect(await mix()).toBe(1);
  });
}

test("the Bench's own messages settle in", async ({ page }) => {
  await openBench(page);
  await page.getByRole("button", { name: en.calc.log, exact: true }).click();
  await expect(page.locator("[data-log-needs-name]")).toHaveCSS("animation-name", "kx-settle");
  await expect(page.locator("#calc-name")).toBeFocused();
  await page.locator("#calc-size").fill("0");
  await expect(page.locator("#pour-along-off")).toHaveCSS("animation-name", "kx-settle");
});
