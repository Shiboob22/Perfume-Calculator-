import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { USER, json, signIn } from "./helpers.js";

test.use({ serviceWorkers: "block", reducedMotion: "reduce", timezoneId: "Africa/Cairo" });

const rooms = ["journal", "wardrobe", "atlas", "nose", "salon"];
const batchId = "aaaaaaaa-aaaa-4aaa-8aaa-000000000001";
const bottleId = "bbbbbbbb-bbbb-4bbb-8bbb-000000000001";
const fragrance = {
  id: "cccccccc-cccc-4ccc-8ccc-000000000001", name: "Example fragrance",
  accords: ["Fresh", "Woody", "Soft", "Amber"], total: 1,
};
const now = new Date("2026-12-15T12:00:00Z");

async function setup(page, locale) {
  await page.clock.setFixedTime(now);
  await signIn(page);
  await page.addInitScript(({ flags, loc }) => {
    localStorage.setItem("sh-locale", loc);
    for (const flag of flags) localStorage.setItem(`kyphira.flag.${flag}`, "1");
  }, { flags: rooms.filter((room) => room !== "journal"), loc: locale });
  const batch = {
    id: batchId, user_id: USER.id, batch_no: 1, fragrance_name: "Example batch", tier: "woody",
    blend_date: "2026-12-01", created_at: "2026-12-01T12:00:00Z",
    batch_checkins: [{ id: "checkin-001", day: 0, scheduled_day: 0, note: "First impression" }],
  };
  const bottle = { id: bottleId, name: "Example bottle", status: "owned", kind: "bottle", family: "woody", clusters: [] };
  const wear = (worn_on) => ({ bottle_id: bottleId, worn_on });
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname.endsWith("/auth/v1/user")) return json(route, USER);
    if (pathname.endsWith("/profiles")) return json(route, [{ locale, onboarded_at: "2026-10-01T00:00:00Z" }]);
    if (pathname.endsWith("/is_admin")) return json(route, false);
    if (pathname.endsWith("/atlas_search")) return json(route, [fragrance]);
    if (pathname.endsWith("/wardrobe_bottles")) return json(route, [bottle]);
    if (pathname.endsWith("/wear_log")) return route.request().method() === "POST"
      ? json(route, { id: "new-wear", ...route.request().postDataJSON() })
      : json(route, [wear("2026-12-12"), wear("2026-12-12"), wear("2026-12-11")]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/api/me") return json(route, { plan: "free", features: [], batchCap: 25, journalWindow: 3 });
    if (pathname === "/api/batches") return json(route, { batches: [batch] });
    if (pathname === "/api/ai") return json(route, { kind: "picks", picks: [{ ...fragrance, matched: ["Amber"] }] });
    return json(route, {});
  });
}

async function auditViewport(page) {
  const result = await page.evaluate(() => {
    const swatch = document.createElement("span");
    swatch.hidden = true;
    swatch.style.color = "var(--c-amber)";
    swatch.style.backgroundColor = "var(--c-action-hover)";
    document.body.append(swatch);
    const colors = getComputedStyle(swatch);
    const fills = new Set([colors.color, colors.backgroundColor]);
    swatch.remove();
    const active = [...document.querySelectorAll(
      'button, a[href], summary, input[type="button"], input[type="submit"], [role="button"], [role="link"]',
    )].filter((action) => {
      const style = getComputedStyle(action);
      if (!fills.has(style.backgroundColor) || style.opacity === "0") return false;
      const r = action.getBoundingClientRect();
      const left = Math.max(r.left, 0), right = Math.min(r.right, innerWidth);
      const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, innerHeight);
      return right > left && bottom > top
        && action.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
    });
    return {
      labels: active.map((action) => (action.getAttribute("aria-label") || action.textContent || action.value || "").trim()),
      fits: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    };
  });
  expect(result.labels.length, JSON.stringify(result.labels)).toBeLessThanOrEqual(1);
  expect(result.fits).toBe(true);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual([]);
}

async function firstScreen(page, info, room, locale) {
  await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
  await auditViewport(page);
  await page.evaluate(() => document.fonts.ready);
  const shot = info.outputPath(`${room}-${locale}.png`);
  await page.screenshot({ path: shot });
  await info.attach(`${room} room header`, { path: shot, contentType: "image/png" });
  if (locale === "ar") {
    const viewport = page.viewportSize();
    await page.emulateMedia({ colorScheme: "dark" });
    if (info.project.name === "phone") await page.setViewportSize({ ...viewport, width: 320 });
    await auditViewport(page);
    if (room === "wardrobe" && info.project.name === "phone") {
      const clipped = await page.locator("[data-wear-day] time").evaluateAll((days) => days.some((day) => {
        const cell = day.getBoundingClientRect();
        const name = day.querySelector("[aria-hidden]").getBoundingClientRect();
        return name.left < cell.left - 1 || name.right > cell.right + 1;
      }));
      expect(clipped).toBe(false);
      await page.screenshot({ path: info.outputPath("wardrobe-ar-320.png") });
    }
    await page.setViewportSize(viewport);
    await page.emulateMedia({ colorScheme: "light" });
  }
}

for (const [locale, copy] of [["en", en], ["ar", ar]]) {
  for (const room of rooms) {
    test(`${locale}: ${room} opens with the room identity and one primary action at most`, async ({ page }, info) => {
      test.setTimeout(60_000); // Includes up to two axe scans and room interactions.
      await setup(page, locale);
      await page.goto(room === "atlas" ? "/atlas?accord=aMBer" : room === "salon" ? "/salon/me" : `/${room}`);
      const header = page.locator(`[data-room-header="${room}"]`);
      await expect(header.getByRole("heading", { level: 1 })).toHaveCount(1);
      const plan = page.getByRole("button", { name: copy.upgrade.badgeFree, exact: true });
      const other = header.locator("[data-room-other]");
      await expect(other).toHaveText(copy.site.compounding.rooms[room].other);
      await expect(other).toHaveAttribute("lang", locale === "en" ? "ar" : "en");

      await expect(plan).toBeVisible();
      await expect(plan).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(plan).toHaveCSS("border-top-style", "solid");

      if (room === "journal") {
        const figure = page.locator("[data-room-figure]");
        const { batchRest, no, progress, milestones, dots } = copy.journal.page;
        const day = progress.replace("{n}", "14");
        await expect(figure.getByText(batchRest.replace("{batch}", no.replace("{no}", "001")).replace("{progress}", day), { exact: true })).toBeVisible();
        const marks = figure.getByRole("img");
        await expect(marks).toHaveAccessibleName(new RegExp(`${milestones.w2} ${dots.reached}`));
        await expect(marks.locator("[data-milestone-dot]")).toHaveCount(5);
        await expect(marks.locator('[data-milestone-dot][aria-hidden="true"]')).toHaveText(["", "", "", "", ""]);
        await expect(marks.locator('[data-milestone-dot="note"]')).toHaveCount(1);
        await expect(marks.locator('[data-milestone-dot="future"]').first()).toHaveCSS("border-top-style", "dashed");
        const addNote = page.locator("[data-room-primary]");
        await expect(addNote).toHaveText(copy.journal.page.todayStrip.add);
        const strip = page.getByRole("region", { name: copy.journal.page.todayStrip.title });
        await expect(strip.getByRole("button", { name: copy.journal.page.todayStrip.add, exact: true })).toHaveCount(0);
        const card = strip.locator(`[data-today-card="${batchId}"]`).getByRole("button");
        await expect(card).toHaveCount(1);
        await firstScreen(page, info, room, locale);
        await plan.click();
        const upgrade = page.getByRole("dialog");
        await expect(upgrade).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(upgrade).toBeHidden();
        await addNote.click();
        await expect(page.getByLabel(copy.journal.page.note, { exact: true })).toBeFocused();
        await expect(page.locator("[data-journal-day]")).toHaveText(day);
      } else if (room === "wardrobe") {
        const week = header.getByRole("list", { name: copy.wardrobe.weekWear });
        await expect(week.getByRole("listitem")).toHaveCount(7);
        await expect(week.locator('time > [aria-hidden="true"]')).toHaveText(copy.wardrobe.weekdays);
        await expect(week.locator('[data-wear-day="2026-12-12"]')).toContainText("2");
        await expect(week.locator('[data-wear-day="2026-12-11"]')).toHaveCount(0);
        const log = page.getByRole("button", { name: copy.wardrobe.today.logWearing, exact: true });
        await expect(log).toHaveCount(1);
        await expect(page.getByText(copy.wardrobe.today.logWearing, { exact: true })).toHaveCount(1);
        const field = page.getByLabel(copy.wardrobe.today.chooseBottle);
        await expect(field).toBeHidden();
        await firstScreen(page, info, room, locale);
        await log.click();
        await expect(log).toHaveAttribute("aria-expanded", "true");
        await expect(field).toBeFocused();
        await field.selectOption(bottleId);
        await page.getByRole("button", { name: copy.wardrobe.today.save, exact: true }).click();
        await expect(week.locator('[data-wear-day="2026-12-15"] span[dir="ltr"]')).toHaveText("1");
      } else if (room === "atlas") {
        const bars = page.locator("[data-accord-bar]");
        await expect(bars).toHaveCount(3);
        await expect(page.locator("[data-accord-match]")).toHaveCount(1);
        await expect(page.locator("[data-accord-match]")).toContainText("Amber");
        await firstScreen(page, info, room, locale);
        // A catalog query without an applied accord has no highlighted bars.
        await page.goto("/atlas?q=example");
        await expect(bars).toHaveCount(3);
        await expect(page.locator("[data-accord-match]")).toHaveCount(0);
        await page.goto("/atlas/accord/amber");
        await expect(page.locator("[data-accord-match]")).toHaveCount(1);
      } else if (room === "nose") {
        await expect(page.getByText(copy.nose.safety.split(/(?<=\.)\s+/)[0], { exact: true })).toBeVisible();
        await firstScreen(page, info, room, locale);
        await page.getByLabel(copy.nose.label).fill(locale === "ar" ? "عطر دافئ" : "Warm woods");
        await page.getByRole("button", { name: copy.nose.ask, exact: true }).click();
        await expect(page.getByRole("heading", { name: copy.nose.heading })).toBeVisible();
        await expect(page.getByText(copy.nose.matched.replace("{list}", "Amber"))).toBeVisible();
      } else {
        await expect(header).toContainText(copy.site.compounding.rooms.salon.pill);
        await expect(page.getByRole("checkbox", { name: copy.salon.me.public })).not.toBeChecked();
        await firstScreen(page, info, room, locale);
      }
    });
  }
}

for (const locale of ["en", "ar"]) {
  for (const width of [375, 1280]) {
    for (const room of ["bench", ...rooms, "library"]) {
      test(`${locale}: ${room} keyboard focus at ${width}px`, async ({ page }, info) => {
        test.skip(info.project.name !== "desktop", "the viewport is set explicitly");
        test.setTimeout(60_000);
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: locale === "ar" ? "dark" : "light" });
        await setup(page, locale);
        await page.goto(room === "library" && locale === "ar" ? "/ar/library" : `/${room}`);
        const main = page.getByRole("main");
        await expect(main.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
        await expect(main.locator("[data-skeleton]")).toHaveCount(0);
        await page.evaluate(() => document.fonts.ready);

        let reached = 0;
        let completed = false;
        for (let i = 0; i < 160; i++) {
          await page.keyboard.press("Tab");
          const focus = await page.evaluate(() => {
            const el = document.activeElement;
            if (el === document.body) return { end: true };
            if (!el?.closest("main")) return null;
            const style = getComputedStyle(el);
            return {
              caption: el.getAttribute("aria-label") || el.id || el.textContent?.trim() || el.tagName,
              visible: el.matches(":focus-visible") && style.outlineStyle === "solid" && parseFloat(style.outlineWidth) >= 2,
              disabled: el.matches(":disabled"),
            };
          });
          if (!focus) continue;
          if (focus.end) {
            completed = true;
            break;
          }
          expect(focus.disabled, focus.caption).toBe(false);
          expect(focus.visible, focus.caption).toBe(true);
          if (reached++ === 0) {
            const path = info.outputPath(`focus-${room}-${locale}-${width}.png`);
            await page.screenshot({ path });
            await info.attach(`${room}-${locale}-${width}-focus`, { path, contentType: "image/png" });
          }
        }
        expect(reached).toBeGreaterThan(0);
        expect(completed, "Tab returns to the document after the last control").toBe(true);

        if (width === 375) {
          for (const colorScheme of ["light", "dark"]) {
            await page.emulateMedia({ colorScheme });
            const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
            expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]), colorScheme).toEqual([]);
          }
        }
      });
    }
  }
}

// No hover box on quiet controls (owner 2026-12-16: it drew a frame round the logo and whole rows).
test("Atlas actions show press and loading feedback, no hover box", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "checks mouse hover and press");
  await setup(page, "en");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => localStorage.setItem("kyphira.flag.motion", "1"));
  let sendResults;
  const results = new Promise((resolve) => { sendResults = resolve; });
  await page.route("**/rest/v1/rpc/atlas_search", async (route) => {
    await results;
    await json(route, [fragrance]);
  });
  await page.goto("/atlas");
  const search = page.getByRole("search");
  const filter = search.getByText(en.atlas.search.filters, { exact: true });
  await filter.hover();
  await expect(filter).toHaveCSS("outline-style", "none");
  await page.mouse.down();
  await expect(filter).toHaveCSS("scale", "0.985");
  await page.mouse.up();
  await search.getByRole("searchbox").fill("Amber");
  await search.getByRole("button", { name: en.atlas.search.submit }).click();
  await expect(page.locator("[data-skeleton]")).toContainText(en.app.loading);
  sendResults();
  await expect(page.getByRole("link", { name: fragrance.name })).toBeVisible();
  await expect(page.locator("[data-skeleton]")).toHaveCount(0);
});

test("Nose disables suggestions while the search is running", async ({ page }) => {
  await setup(page, "en");
  let sendResults;
  const results = new Promise((resolve) => { sendResults = resolve; });
  await page.route("**/api/ai", async (route) => {
    await results;
    await json(route, { kind: "picks", picks: [{ ...fragrance, matched: ["Amber"] }] });
  });
  await page.goto("/nose");
  const starter = page.getByRole("group", { name: en.nose.startersLabel }).getByRole("button").first();
  await starter.click();
  const busy = page.getByRole("button", { name: en.nose.asking, exact: true });
  await expect(busy).toBeDisabled();
  await expect(busy).toHaveAttribute("aria-busy", "true");
  await expect(starter).toBeDisabled();
  await expect(starter).toHaveCSS("cursor", "not-allowed");
  await expect(page.getByText(en.nose.thinking, { exact: true })).toBeVisible();
  sendResults();
  await expect(starter).toBeEnabled();
  await expect(busy).toHaveCount(0);
});
