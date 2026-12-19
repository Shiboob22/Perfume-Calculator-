import { expect, test } from "@playwright/test";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { FEATURES } from "../src/lib/entitlements.js";
import { USER, json, signIn } from "./helpers.js";

test.use({ serviceWorkers: "block", reducedMotion: "reduce", timezoneId: "Africa/Cairo", storageState: { cookies: [], origins: [] } });

const buyer = "Sara";
const scent = "Oud Study";
const code = "0123456789abcdef0123456789abcdef";
const fragranceId = "22222222-2222-4222-8222-222222222222";
const values = (pattern, tokens) => Object.entries(tokens).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, value), pattern);
const date = "2026-12-15T12:00:00Z";

function journey(flow, locale, page, info) {
  const counts = { flow, locale, project: info.project.name, screens: 0, taps: 0, fields: 0, waits: [] };
  return {
    screen() { counts.screens++; },
    async tap(el) { await el.click(); counts.taps++; },
    async type(el, text) {
      if (!await el.evaluate((field) => field === document.activeElement)) counts.taps++;
      await el.fill(text);
      counts.fields++;
    },
    async select(el, option) { await el.selectOption(option); counts.taps++; },
    async wait(name, assertion) {
      const start = performance.now();
      await assertion();
      counts.waits.push({ name, ms: Math.round(performance.now() - start) });
    },
    async finish(extra = {}) {
      const result = { ...counts, viewport: page.viewportSize(), ...extra };
      console.log(`COUNTED_FLOW ${JSON.stringify(result)}`);
      await info.attach("counted-flow", { body: JSON.stringify(result, null, 2), contentType: "application/json" });
    },
  };
}

async function sellerApi(page, locale, { firstVisit = false, selling = false } = {}) {
  await page.clock.setFixedTime(new Date(date));
  await page.addInitScript(({ locale, firstVisit }) => {
    localStorage.setItem("sh-locale", locale);
    if (!firstVisit) localStorage.setItem("kyphira.benchTourSeen", "1");
    window.printed = 0;
    window.print = () => {
      window.printed++;
      window.printedWithQr = Boolean(document.querySelector(".print-label [data-label-qr]"));
    };
  }, { locale, firstVisit });
  const profile = {
    locale, default_unit: "ml", default_bottle: 50, digits: "latn", sells: selling,
    currency: "EGP", onboarded_at: firstVisit ? null : date, bench_tour_at: firstVisit ? null : date,
  };
  const db = { batches: [], orders: [], redirect: null };

  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    if (path.endsWith("/auth/v1/otp")) {
      db.redirect = url.searchParams.get("redirect_to");
      return json(route, {});
    }
    if (path.endsWith("/auth/v1/user")) return json(route, USER);
    if (path.endsWith("/profiles")) {
      if (req.method() !== "GET") Object.assign(profile, req.postDataJSON());
      const single = req.headers().accept?.includes("pgrst.object");
      return json(route, single ? profile : [profile]);
    }
    if (path.endsWith("/ensure_fragrance")) return json(route, [{ id: fragranceId, name: scent, tier: "woody" }]);
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    if (url.pathname === "/api/me") {
      return json(route, selling
        ? { plan: "pro", features: FEATURES, batchCap: null }
        : { plan: "free", features: [], batchCap: 25, journalWindow: 3 });
    }
    if (url.pathname === "/api/checkins" && method === "POST") {
      const checkin = { ...req.postDataJSON(), created_at: date };
      db.batches.find((batch) => batch.id === checkin.batch_id).batch_checkins.push(checkin);
      return json(route, { checkin }, 201);
    }
    if (url.pathname !== "/api/batches") return json(route, {});
    if (url.searchParams.get("resource") === "orders") {
      if (method === "GET") return json(route, { orders: db.orders });
      const body = req.postDataJSON();
      if (method === "POST") {
        const order = { ...body, status: "queued", group_mode: "mix", user_id: USER.id };
        db.orders.push(order);
        return json(route, { order }, 201);
      }
      const order = db.orders.find((row) => row.id === body.id);
      order.status = body.status;
      return json(route, { order });
    }
    if (method === "POST") {
      const body = req.postDataJSON();
      const batch = { ...body, user_id: USER.id, batch_no: db.batches.length + 1, created_at: date, batch_checkins: [] };
      db.batches.unshift(batch);
      const linked = db.orders.filter((row) => body.order_ids?.includes(row.id));
      for (const order of linked) {
        Object.assign(order, { status: "resting", batch_id: batch.id, buyer_code: code, batches: batch });
      }
      return json(route, { batch, orders_linked: linked.length }, 201);
    }
    const id = url.searchParams.get("id");
    return json(route, { batches: id ? db.batches.filter((batch) => batch.id === id) : db.batches });
  });
  return db;
}

async function logFromBench(page, flow, copy) {
  await flow.type(page.getByRole("combobox", { name: copy.calc.name }), scent);
  await flow.tap(page.getByRole("button", { name: copy.calc.log, exact: true }));
  await flow.wait("batch saved", () => expect(page.locator("[data-journal-door]")).toBeVisible());
}

async function expectTapTarget(control) {
  await control.scrollIntoViewIfNeeded();
  expect(await control.evaluate(el => {
    const r = el.getBoundingClientRect();
    const edges = [-21.5, 21.5];
    return r.width >= 44 && r.height >= 44 && edges.every(x => edges.every(y =>
      el.contains(document.elementFromPoint(r.x + r.width / 2 + x, r.y + r.height / 2 + y))));
  })).toBe(true);
}

for (const [locale, copy] of [["en", en], ["ar", ar]]) {
  test(`${locale}: switching language and stepping back preserve the first visit`, async ({ page }) => {
    const db = await sellerApi(page, locale, { firstVisit: true });
    const other = locale === "ar" ? en : ar;
    const button = name => page.getByRole("button", { name, exact: true });
    const bottle = "?size=50&unit=ml&conc=30&ref=home";
    await page.goto((locale === "ar" ? "/ar/bench" : "/bench") + bottle);
    await page.getByLabel(copy.auth.emailLabel).fill(USER.email);
    await expectTapTarget(button(copy.language.switchTo));
    await button(copy.language.switchTo).press("Enter");
    await expect(button(other.language.switchTo)).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "ltr" : "rtl");
    await expect(page.getByLabel(other.auth.emailLabel)).toHaveValue(USER.email);
    expect(new URL(page.url()).search).toBe(bottle);
    await page.keyboard.press("Enter");
    await expectTapTarget(page.locator("[data-auth-back]"));
    await button(copy.auth.sendLink).click();
    await expect(page.getByRole("heading", { name: copy.auth.checkInbox })).toBeVisible();
    await signIn(page);
    await page.goto(db.redirect);
    await expectTapTarget(button(copy.onboarding.skip));
    await button(copy.onboarding.next).click();
    await expectTapTarget(button(copy.onboarding.back));
    await button(copy.onboarding.back).press("Enter");
    await expect(page.locator("legend span")).toBeFocused();
    await button(copy.onboarding.skip).press("Enter");
    await expectTapTarget(button(copy.tour.skip));
    await button(copy.tour.skip).press("Enter");
    await expect(page.locator("[data-tour-card]")).toHaveCount(0);
  });

  test(`${locale}: a Home bottle survives the email return and first tour`, async ({ page }) => {
    const db = await sellerApi(page, locale, { firstVisit: true });
    const path = locale === "ar" ? "/ar/bench" : "/bench";
    const url = path + "?size=50&unit=ml&conc=30&ref=home";
    await page.goto(url);
    await page.getByLabel(copy.auth.emailLabel).fill(USER.email);
    await page.getByRole("button", { name: copy.auth.sendLink }).click();
    await expect(page.getByRole("heading", { name: copy.auth.checkInbox })).toBeVisible();
    expect(db.redirect).toBe(new URL(url, page.url()).href);
    await signIn(page);
    await page.goto(db.redirect);
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: copy.onboarding.next }).click();
    await page.getByRole("button", { name: copy.onboarding.finish }).click();
    const tour = page.locator("[data-tour-card]");
    await expect(tour).toContainText(copy.tour.steps[0][0]);
    await tour.getByRole("button", { name: copy.tour.skip }).click();
    await expect(page.locator("#calc-size")).toHaveValue("50");
    await expect(page.locator("#calc-readout")).toContainText("41.40");
    const density = values(copy.calc.densityLineFamily, { d: "0.87" });
    await expect(page.locator("[data-quick-result], #calc-readout").getByText(density, { exact: true }).filter({ visible: true })).toHaveCount(1);
  });

  test(`${locale}: count sign-in, onboarding, and first batch`, async ({ page }, info) => {
    const flow = journey("signup", locale, page, info);
    const db = await sellerApi(page, locale, { firstVisit: true });
    await page.goto(locale === "ar" ? "/ar/bench" : "/bench");
    flow.screen(); // Sign-in.
    await flow.type(page.getByLabel(copy.auth.emailLabel), USER.email);
    await flow.tap(page.getByRole("button", { name: copy.auth.sendLink }));
    await flow.wait("link requested", () => expect(page.getByRole("heading", { name: copy.auth.checkInbox })).toBeVisible());
    flow.screen(); // Check inbox.
    expect(db.redirect).toBeTruthy();
    // The inbox is outside Kyphira. Simulate opening the link with a signed-in session.
    await signIn(page);
    await flow.wait("magic-link return", async () => {
      await page.goto(db.redirect);
      await expect(page.getByRole("heading", { name: copy.onboarding.title })).toBeVisible();
    });
    for (let n = 1; n <= 4; n++) {
      flow.screen();
      await expect(page.getByText(values(copy.onboarding.step, { n }), { exact: true })).toBeVisible();
      if (n > 1) await expect(page.locator("legend span")).toBeFocused();
      if (n < 4) await flow.tap(page.getByRole("button", { name: copy.onboarding.next }));
    }
    await flow.tap(page.getByRole("button", { name: copy.onboarding.finish }));
    await flow.wait("onboarding saved", () => expect(page.getByRole("combobox", { name: copy.calc.name })).toBeVisible());
    flow.screen(); // Bench.
    const tour = page.locator("[data-tour-card]").getByRole("button", { name: copy.tour.skip });
    await expect(tour).toBeVisible();
    flow.screen(); // Automatic tour. This journey chooses to skip it.
    await flow.tap(tour);
    await logFromBench(page, flow, copy);
    expect(db.batches).toHaveLength(1);
    await flow.finish();
  });

  test(`${locale}: saving keeps keyboard focus unless the user moves on`, async ({ page, browserName }) => {
    const db = await sellerApi(page, locale);
    await signIn(page);
    await page.goto(locale === "ar" ? "/ar/bench" : "/bench");
    await page.getByRole("combobox", { name: copy.calc.name }).fill(scent);
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    let posts = 0;
    await page.route("**/api/batches", async route => {
      if (route.request().method() === "POST") {
        posts++;
        await pending;
      }
      await route.fallback();
    });
    await page.getByRole("button", { name: copy.calc.log, exact: true }).press("Enter");
    const saving = page.getByRole("button", { name: copy.calc.saving, exact: true });
    await expect(saving).toBeFocused();
    await expect(saving).toBeDisabled();
    await page.keyboard.press("Space");
    await page.keyboard.press("Enter");
    // WebKit uses Option-Tab to include buttons in keyboard navigation.
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    const next = page.getByRole("button", { name: copy.calc.formulas.save, exact: true });
    await expect(next).toBeFocused();
    release();
    const door = page.locator("[data-journal-door]");
    await expect(door).toBeVisible();
    await expect(next).toBeFocused();
    await page.keyboard.press(browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
    await expect(door).toBeFocused();
    expect(posts).toBe(1);
    expect(db.batches).toHaveLength(1);
  });

  test(`${locale}: count logged batch to first note`, async ({ page }, info) => {
    const flow = journey("journal", locale, page, info);
    const db = await sellerApi(page, locale);
    await signIn(page);
    await page.goto(locale === "ar" ? "/ar/bench" : "/bench");
    await page.getByRole("combobox", { name: copy.calc.name }).fill(scent);
    await page.getByRole("button", { name: copy.calc.log, exact: true }).press("Enter");
    await expect(page.locator("[data-journal-door]")).toBeFocused();
    flow.screen(); // The Bench after saving is the start of this journey.
    await expect(page.getByText(values(copy.calc.loggedNo, { no: "001" }))).toBeVisible();
    await flow.tap(page.locator("[data-journal-door]"));
    await expect(page).toHaveURL(new RegExp(`/journal\\?batch=${db.batches[0].id}$`));
    const note = page.getByLabel(copy.journal.page.note, { exact: true });
    await flow.wait("Journal ready", () => expect(note).toBeVisible());
    await expect(page.locator('[data-node="d1"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-note-block] h3")).toContainText(locale === "ar" ? "اليوم 0" : "Day 0");
    flow.screen();
    await flow.type(note, "A softer opening.");
    await flow.tap(page.getByRole("button", { name: copy.journal.page.save, exact: true }));
    await flow.wait("note saved", () => expect(page.getByRole("status").filter({ hasText: copy.journal.page.saved })).toBeVisible());
    expect(db.batches[0].batch_checkins[0].note).toBe("A softer opening.");
    expect(db.batches[0].batch_checkins[0].scheduled_day).toBe(0);
    await flow.finish();
  });

  test(`${locale}: count order, weighing, bottling, and printing`, async ({ page }, info) => {
    const flow = journey("seller", locale, page, info);
    const db = await sellerApi(page, locale, { selling: true });
    const o = copy.orders;
    const b = copy.bench;
    await signIn(page);
    await page.goto(locale === "ar" ? "/ar/bench/orders" : "/bench/orders");
    flow.screen();
    await flow.tap(page.getByRole("button", { name: o.add, exact: true }));
    flow.screen();
    const form = page.getByRole("dialog", { name: o.form.title });
    await expect(form.getByLabel(o.form.buyer)).toBeFocused();
    await flow.type(form.getByLabel(o.form.buyer), buyer);
    await flow.type(form.getByLabel(o.form.scent), scent);
    await flow.select(form.getByLabel(o.form.family, { exact: true }), "woody");
    await flow.tap(form.getByRole("button", { name: o.form.save, exact: true }));
    const weigh = page.getByRole("link", { name: values(o.weigh.labelFor, { mix: "52.50", scent }) });
    await flow.wait("order saved", () => expect(weigh).toBeVisible());
    await flow.tap(weigh);
    flow.screen();
    await flow.tap(page.getByRole("button", { name: b.start }));
    flow.screen();
    await flow.tap(page.getByRole("checkbox", { name: b.prepare.confirm }));
    const next = page.getByRole("button", { name: b.next, exact: true });
    const nextStep = async () => { await flow.tap(next); flow.screen(); };
    const grams = async (label) => {
      const figure = page.getByText(label, { exact: true }).locator("xpath=following-sibling::p[1]");
      return (await figure.textContent()).replace(/[^\d.]/g, "");
    };
    await nextStep(); // Tare.
    await nextStep(); // Oil.
    await flow.type(page.getByLabel(b.oil.actual), await grams(b.oil.target));
    await nextStep(); // Ethanol.
    await flow.type(page.getByLabel(b.alcohol.actual), await grams(b.alcohol.target));
    await nextStep(); // Mix.
    await nextStep(); // Check.
    await nextStep(); // Label and log.
    await flow.tap(page.getByRole("button", { name: b.label.log }));
    const back = page.getByRole("button", { name: o.weigh.back, exact: true });
    await flow.wait("mix logged", () => expect(back).toBeVisible());
    await flow.tap(back);
    flow.screen(); // Bottling queue.
    const bottle = page.getByRole("button", { name: values(o.bottle.markFor, { name: buyer }) });
    await flow.wait("linked order loaded", () => expect(bottle).toBeVisible());
    await flow.tap(bottle);
    await flow.tap(page.getByRole("button", { name: o.bottle.anyway }));
    await flow.wait("bottle marked", () => expect(page.getByRole("button", { name: values(o.bottle.handFor, { name: buyer }) })).toBeVisible());
    await flow.tap(page.getByRole("link", { name: values(o.bottle.labelFor, { name: buyer }) }));
    flow.screen();
    const print = page.getByRole("button", { name: copy.cards.print });
    await flow.wait("label ready", () => expect(print).toBeEnabled());
    await flow.tap(print);
    expect(await page.evaluate(() => [window.printed, window.printedWithQr])).toEqual([1, true]);
    expect(db.orders[0].status).toBe("bottled");
    await flow.finish();
  });

  test(`${locale}: count buyer feedback and reorder`, async ({ page }, info) => {
    const flow = journey("buyer", locale, page, info);
    const b = copy.buyer;
    const submitted = [];
    const bottle = { shop: "Example shop", scent, family: "woody", size_ml: 50, strength_pct: 25, bottled_on: "2026-12-01", can_edit: true };
    await page.route("**/api/batches?**", (route) => {
      if (route.request().method() === "GET") return json(route, { order: bottle });
      const body = route.request().postDataJSON();
      submitted.push(body);
      return body.feedback ? json(route, { order: { ...bottle, feedback: body.feedback } }) : json(route, { requested: true }, 201);
    });
    await page.goto(`${locale === "ar" ? "/ar" : ""}/o/${code}`);
    await flow.wait("bottle loaded", () => expect(page.getByRole("heading", { name: scent })).toBeVisible());
    flow.screen();
    const form = page.locator("[data-buyer-feedback]");
    await flow.tap(form.getByRole("button", { name: values(b.ratingN.other, { count: 4 }) }));
    await flow.tap(form.getByRole("button", { name: b.lasts.h4to8 }));
    await flow.tap(form.getByRole("button", { name: b.tag.sweet }));
    await flow.type(form.getByLabel(b.note), "Lovely at night");
    await flow.tap(form.getByRole("button", { name: b.send, exact: true }));
    await flow.wait("feedback sent", () => expect(form.getByRole("status")).toHaveText(values(b.sentTo, { shop: bottle.shop })));
    const again = page.locator("[data-buyer-again]");
    await flow.tap(again.getByRole("button", { name: b.again.open }));
    flow.screen();
    await expect(again.getByLabel(b.again.name)).toBeFocused();
    await flow.type(again.getByLabel(b.again.name), buyer);
    await flow.type(again.getByLabel(b.again.phone), "+20 111 222 3333");
    await flow.tap(again.getByRole("button", { name: b.again.send }));
    await flow.wait("reorder sent", () => expect(again.getByRole("status")).toHaveText(values(b.again.sentTo, { shop: bottle.shop })));
    flow.screen();
    expect(submitted).toHaveLength(2);
    expect(submitted[1].reorder).toEqual({ name: buyer, phone: "+20 111 222 3333" });
    await flow.finish();
  });
}
