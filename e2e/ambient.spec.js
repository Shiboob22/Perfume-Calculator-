import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "block" });

// The homepage bench rhythm (src/site/Ambient.jsx, src/site/templeSound.js),
// enabled by default, against the production build.
const setup = (page, { names = [], motion } = {}) =>
  page.addInitScript(({ list, motion }) => {
    for (const n of list) localStorage.setItem(`kyphira.flag.${n}`, "1");
    if (motion) localStorage.setItem("kyphira.motion", motion);
    // Tap the output: every AudioContext's destination also feeds an analyser.
    const O = window.AudioContext;
    window.__contexts = 0;
    window.AudioContext = class extends O {
      constructor(o) {
        super(o);
        window.__contexts++;
        const tap = this.createGain(), an = this.createAnalyser();
        tap.connect(super.destination); tap.connect(an);
        Object.defineProperty(this, "destination", { get: () => tap });
        window.__ac = this; window.__an = an;
      }
    };
  }, { list: names, motion });

// Measure over a phrase so silence between taps cannot hide a playing track.
const level = (page) => page.evaluate(async () => {
  const block = new Float32Array(window.__an.fftSize);
  const end = performance.now() + 2400;
  let peak = 0;
  do {
    window.__an.getFloatTimeDomainData(block);
    const rms = Math.sqrt(block.reduce((sum, value) => sum + value * value, 0) / block.length);
    peak = Math.max(peak, rms);
    if (peak > 0.01) break;
    await new Promise(requestAnimationFrame);
  } while (performance.now() < end);
  return 20 * Math.log10(peak || 1e-9);
});

test("the homepage track is absent on the Library", async ({ page }) => {
  await setup(page);
  const fetched = [];
  page.on("request", (request) => {
    if (request.url().includes("/media/bench-sound.m4a")) fetched.push(request.url());
  });
  await page.goto("/library");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("[data-ambient]")).toHaveCount(0);
  expect(fetched).toEqual([]);
});

test("the scroll homepage plays the same default track", async ({ page }) => {
  await setup(page, { names: ["compounding"] });
  const track = page.waitForResponse((response) => response.url().endsWith("/media/bench-sound.m4a") && response.ok());
  await page.goto("/ar/");
  await expect(page.locator('[data-stage="origin"] [data-ambient]')).toHaveCount(1);
  await expect(page.locator("[data-ambient]")).toHaveCount(1);
  await page.mouse.click(5, 5);
  await track;
});

test("plays by default: starts on load (or the first press anywhere), Stop is remembered, Listen clears it", async ({ page }) => {
  await setup(page);
  const fetched = [];
  page.on("request", (r) => r.url().includes("/media/bench-sound.m4a") && fetched.push(r.url()));
  await page.goto("/");
  const button = page.locator("[data-ambient]");
  await expect(button).toHaveText(/Listen/);
  expect(await page.evaluate(() => window.__contexts)).toBe(0);
  expect(fetched).toHaveLength(0);
  await page.mouse.click(5, 5); // the first press starts the sound even outside the player
  await expect.poll(() => fetched.length, { timeout: 8000 }).toBe(1);
  await expect(button).toHaveAttribute("aria-pressed", "true", { timeout: 8000 });
  await expect(button).toHaveText(/Stop the sound/);
  await expect.poll(() => level(page), { timeout: 8000 }).toBeGreaterThan(-40); // real sound, not silence
  expect(await page.evaluate(() => window.__contexts)).toBe(1);
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => page.evaluate(() => window.__ac.state), { timeout: 4000 }).toBe("closed");

  await page.reload(); // stopped stays stopped on this device
  await expect(page.locator("[data-ambient]")).toHaveText(/Listen/);
  await page.waitForTimeout(500);
  expect(fetched).toHaveLength(1);
  await page.locator("[data-ambient]").click();
  await expect(page.locator("[data-ambient]")).toHaveAttribute("aria-pressed", "true", { timeout: 8000 });
  expect(await page.evaluate(() => localStorage.getItem("kyphira.ambientStopped"))).toBeNull();
});

test("a double press on Listen starts one copy", async ({ page }) => {
  await setup(page);
  await page.addInitScript(() => localStorage.setItem("kyphira.ambientStopped", "1"));
  await page.goto("/");
  const button = page.locator("[data-ambient]");
  await button.scrollIntoViewIfNeeded();
  await button.dblclick();
  await expect.poll(() => level(page), { timeout: 8000 }).toBeGreaterThan(-40);
  expect(await page.evaluate(() => window.__contexts)).toBe(1);
  await expect(button).toHaveAttribute("aria-pressed", "true");
});

test("phone: a tap anywhere lets the sound in (a finger's press counts on touchend, not pointerdown)", async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, "touch screens only");
  await setup(page);
  await page.goto("/");
  await expect(page.locator("[data-ambient]")).toHaveCount(1);
  await page.touchscreen.tap(20, 300);
  await expect(page.locator("[data-ambient]")).toHaveAttribute("aria-pressed", "true", { timeout: 10000 });
  await expect.poll(() => level(page), { timeout: 10000 }).toBeGreaterThan(-40);
});

test("Arabic label", async ({ page }) => {
  await setup(page);
  await page.goto("/ar/");
  await expect(page.locator("[data-ambient]")).toHaveText(/^(شغّل الصوت|وقّف الصوت)$/);
});

test("Motion Off: no Listen button, nothing plays", async ({ page }) => {
  await setup(page, { motion: "off" });
  await page.goto("/");
  await expect(page.locator("#kyphi-h")).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator("[data-ambient]")).toHaveCount(0);
  expect(await page.evaluate(() => window.__contexts)).toBe(0);
});

test("a failed load says so and offers a reload (a page left open across a deploy)", async ({ page }) => {
  await setup(page);
  await page.route("**/media/bench-sound.m4a", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/");
  const button = page.locator("[data-ambient]");
  await button.click();
  await expect(page.locator("[data-ambient-failed]")).toHaveText("Couldn’t load the sound.");
  await expect(button).toHaveText(/Reload and try again/);
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await page.unroute("**/media/bench-sound.m4a");
  await Promise.all([page.waitForEvent("load"), button.click()]); // reloads onto the live release
  await expect(page.locator("[data-ambient]")).toHaveText(/Stop the sound|Listen/);
});
