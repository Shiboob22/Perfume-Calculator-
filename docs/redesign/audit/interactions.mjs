/* global process, console, fetch, URL, window, document, localStorage, Storage, PerformanceObserver, getComputedStyle, innerHeight, scrollY */
// Runs in Node and passes callbacks into the page, like the e2e specs.
// UI/UX polish audit, interactions (2026-12-04): open states and keyboard paths.
// Shares its fake session/API with capture.mjs.
// Was: UI/UX polish audit (2026-12-04): every screen × light/dark × 375/768/1280 px (EN),
// plus Arabic light at 375 px as an RTL regression check. Adapted from the
// 2026-11-21 audit script. Serve a build first: PORT=4173 node scripts/serve-dist.mjs
// fake session + fake API (real catalog rows from production search), with
// automatic checks per screen. Writes PNGs + findings.json.
//   OUT=dir BASE=http://localhost:4173 node audit.mjs
const { chromium } = await import("/home/user/Perfume-Calculator-/node_modules/playwright/index.mjs");
import { mkdirSync, writeFileSync } from "node:fs";
const REPO = "/home/user/Perfume-Calculator-";
const { default: AxeBuilder } = await import(`${REPO}/node_modules/@axe-core/playwright/dist/index.mjs`);
const { FEATURES } = await import(`${REPO}/src/lib/entitlements.js`);

const OUT = process.env.OUT || "/home/user/Perfume-Calculator-/docs/redesign/audit/states";
const BASE = process.env.BASE || "http://localhost:4173";
mkdirSync(OUT, { recursive: true });
const PROD = "https://scent-handbook-app.vercel.app";

// ── Real catalog rows ──
const seen = new Map();
for (const q of ["oud", "rose", "vanilla", "bergamot", "tobacco", "iris", "amber", "fig"]) {
  const r = await fetch(`${PROD}/api/search?q=${q}`).then((x) => x.json()).catch(() => null);
  for (const f of r?.results ?? []) if (f.accords?.length >= 3 && f.brand && !seen.has(f.id)) seen.set(f.id, f);
}
const REAL = [...seen.values()].slice(0, 12);
const atlasRow = (f) => ({ ...f, olfactory_family: f.tier, status: "approved", country: null, perfumers: f.perfumers ?? [] });

const USER = { id: "00000000-0000-4000-8000-000000000001", email: "audit@example.test", aud: "authenticated", role: "authenticated" };
const DAY = 86400000;
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const bid = (n) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, "0")}`;
function batch(n, name, tier, daysAgo, notes = [], extra = {}) {
  const started = new Date(Date.now() - daysAgo * DAY - 3600000);
  return {
    id: bid(n), user_id: USER.id, batch_no: n, fragrance_name: name, tier, concentration_pct: 25, amount: 50, unit: "ml",
    blend_date: localDate(started), created_at: started.toISOString(), remind: n % 2 === 0,
    oil_g: 11.88, oil_ml: 12.5, ethanol_g: 30.38, ethanol_ml: 37.5, total_g: 42.25, total_ml: 50, basis: "volume",
    oil_cost: 9, price_per_gram: 0.76, bottle_cost: 2.5, bottles: 1, sale_price: 30, currency: "USD",
    batch_checkins: notes.map(([k, day, note, rating, tags]) => ({ id: `${bid(n)}-${k}`, day, scheduled_day: day, note, rating, tags, skipped: false, created_at: new Date(started.getTime() + day * DAY).toISOString() })),
    shared_recipes: null, ...extra,
  };
}
const BATCHES = () => [
  batch(8, "Amber Room", "oriental", 2, [["d0", 0, "Alcohol bite on top, loud.", 2, ["harsh", "sharp"]]]),
  batch(7, "Oud Nights", "woody", 9, [["d0", 0, "Smoky, sharp.", 2, ["sharp"]], ["w1", 7, "Rounder already.", 3, ["rounder"]]]),
  batch(6, "Neroli Eau", "fresh", 16, [["d0", 0, "Bright neroli, thin.", 2, ["sharp"]], ["w1", 7, "Petitgrain coming through.", 3, ["rounder"]], ["w2", 14, "Settling.", 4, []]]),
  batch(5, "Oud Nights", "woody", 34, [["d0", 0, "Harsh.", 1, []], ["w1", 7, "Better.", 3, []], ["m1", 30, "Deep, smooth.", 4, ["rounder"]]]),
  batch(4, "Santal Dry", "woody", 50),
  batch(3, "Tuberose Soir", "floral", 95, [["m3", 90, "Ready. Creamy.", 5, ["rounder"]]]),
  batch(2, "Tonka Praline", "gourmand", 120),
  batch(1, "Lavender Club", "fougere", 140),
];
const ORDERS = () => [
  { id: "o1", user_id: USER.id, buyer_name: "Sara", buyer_phone: "+20 100 000 0001", scent_text: "Oud Nights", family: "woody", size_ml: 50, strength_pct: 25, price: 400, currency: "EGP", status: "queued", group_mode: "mix", created_at: new Date(Date.now() - 2 * DAY).toISOString() },
  { id: "o2", user_id: USER.id, buyer_name: "Omar", scent_text: "Oud Nights", family: "woody", size_ml: 30, strength_pct: 25, price: 260, list_price: 300, currency: "EGP", status: "queued", group_mode: "mix", created_at: new Date(Date.now() - DAY).toISOString() },
  { id: "o3", user_id: USER.id, buyer_name: "Lina", scent_text: "Neroli Eau", family: "fresh", size_ml: 50, strength_pct: 20, price: 350, currency: "EGP", status: "resting", batch_id: bid(6), batches: { batch_no: 6, blend_date: localDate(new Date(Date.now() - 16 * DAY)) }, group_mode: "mix", created_at: new Date(Date.now() - 17 * DAY).toISOString() },
  { id: "o4", user_id: USER.id, buyer_name: "Mona", scent_text: "Tuberose Soir", family: "floral", size_ml: 50, strength_pct: 25, price: 380, currency: "EGP", status: "handed", batch_id: bid(3), batches: { batch_no: 3, blend_date: localDate(new Date(Date.now() - 95 * DAY)) }, group_mode: "mix", created_at: new Date(Date.now() - 96 * DAY).toISOString() },
];
const INVENTORY = [
  { fragrance_id: "f1", name: "Oud Nights", tier: "woody", stock_g: 96.25, low_threshold_g: 20 },
  { fragrance_id: "f2", name: "Amber Room", tier: "oriental", stock_g: 8.5, low_threshold_g: 10 },
  { fragrance_id: "f3", name: "Neroli Eau", tier: "fresh", stock_g: 41, low_threshold_g: 10 },
];
const bottles = REAL.slice(0, 6).map((f, i) => ({
  id: `77777777-7777-4777-8777-${String(i + 1).padStart(12, "0")}`, user_id: USER.id, status: "owned", kind: "bottle", name: f.name, brand: f.brand,
  clusters: [], projection: null, fill_pct: [95, 70, 40, 85, 15, 60][i], size_ml: [100, 50, 10, 75, 100, 30][i], price: 90, currency: "USD", note: null,
  purchase_date: null, fragrance_id: f.id, family: ["fresh", "woody", "oriental", "floral", "fresh", "woody"][i], created_at: "2026-09-01T00:00:00Z", updated_at: "2026-09-01T00:00:00Z",
}));
const wear = bottles.flatMap((b, i) => Array.from({ length: 6 - i }, (_, k) => ({ id: `w-${i}-${k}`, user_id: USER.id, bottle_id: b.id, worn_on: `2026-11-${String(18 - k).padStart(2, "0")}`, occasion: "casual", time_of_day: null, temp_c: 18, sprays: 4, note: null })));
const posts = REAL.slice(0, 5).map((f, i) => ({ id: `p${i}`, kind: i % 2 ? "review" : "recipe", title: `${f.name}: notes after a week`, body: `The ${f.accords[0].toLowerCase()} opens first, then ${f.accords[1].toLowerCase()}.`, family: f.tier, snapshot: i % 2 ? null : { amount: 50, unit: "ml", concentration_pct: 25, oil_density: 0.95 }, fragrance_id: f.id, fragrance_name: f.name, rating: i % 2 ? 4 : null, status: "published", created_at: `2026-11-${String(15 - i).padStart(2, "0")}T10:00:00Z`, handle: "ada_k", display_name: "Ada K.", likes: 4 + i, liked: false, mine: false }));
const picks = REAL.slice(2, 6).map((f) => ({ id: f.id, name: f.name, brand: f.brand, year: f.year, family: f.tier, accords: f.accords.slice(0, 5), matched: f.accords.slice(0, 2), reason: `${f.accords[0]} first, then ${f.accords[1].toLowerCase()}.` }));

const PRO = { plan: "pro", name: "Pro", features: FEATURES, batchCap: null, formulaCap: null, ingredientCap: null, journalWindow: null, trial: null, batchesUsed: 8 };
const FREE = { plan: "free", name: "Free", features: ["cards.download"], batchCap: 25, formulaCap: null, ingredientCap: 3, journalWindow: 3, trial: null, batchesUsed: 8 };
const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
const BUYER = { shop: "Hisham Blends", scent: "Oud Nights", family: "woody", size_ml: 50, strength_pct: 25, bottled_on: "2026-11-01", feedback: null, can_edit: true };

async function prep(page, { locale, theme, auth = true, plan = "pro", empty = false, fail = false, onboarded = true }) {
  await page.addInitScript(([user, theme, loc, auth]) => {
    try {
      localStorage.setItem("theme", theme); localStorage.setItem("sh-locale", loc);
      localStorage.setItem("kyphira.benchTourSeen", "1");
      ["wardrobe", "atlas", "salon", "nose", "motion", "compounding", "orders"].forEach((n) => localStorage.setItem(`kyphira.flag.${n}`, "1"));
    } catch { /* */ }
    if (auth) {
      const session = JSON.stringify({ access_token: "a", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "r", user });
      const getItem = Storage.prototype.getItem;
      Storage.prototype.getItem = function (k) { return /^sb-.+-auth-token$/.test(k) ? session : getItem.call(this, k); };
    }
    window.__cls = 0;
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); } catch { /* */ }
  }, [USER, theme, locale, auth]);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const req = route.request(); const url = new URL(req.url()); const p = url.pathname;
    const one = (req.headers().accept || "").includes("pgrst.object");
    const rows = (a) => json(route, one ? a[0] ?? null : a);
    if (p.includes("/auth/v1/user")) return json(route, USER);
    if (p.endsWith("/profiles")) return rows([{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: onboarded ? "2026-10-01T00:00:00Z" : null, sells: true, currency: "EGP", shop_name: "Hisham Blends", bench_tour_at: "2026-10-01T00:00:00Z" }]);
    if (p.endsWith("/wardrobe_bottles")) return json(route, empty ? [] : bottles);
    if (p.endsWith("/wear_log")) return json(route, empty ? [] : wear);
    if (p.endsWith("/rpc/is_admin")) return json(route, false);
    if (p.endsWith("/salon_profiles")) return rows([]);
    if (p.endsWith("/rpc/salon_feed")) return json(route, empty ? [] : posts);
    if (p.endsWith("/rpc/atlas_search")) return json(route, REAL.map((f) => ({ ...atlasRow(f), total: REAL.length })));
    if (p.endsWith("/rpc/similar_fragrances")) return json(route, { basis: "accords", similar: REAL.slice(3, 6).map(atlasRow), same_brand: [] });
    if (p.endsWith("/rpc/atlas_wear_stats")) return json(route, { shown: false });
    if (p.endsWith("/fragrances")) { const id = url.searchParams.get("id")?.replace("eq.", ""); return rows(REAL.map(atlasRow).filter((f) => !id || f.id === id)); }
    return json(route, []);
  });
  await page.route("**/api/**", async (route) => {
    const req = route.request(); const url = new URL(req.url()); const p = url.pathname;
    if (fail && p !== "/api/me") return json(route, { code: "server_error" }, 500);
    if (p === "/api/me") return json(route, plan === "pro" ? PRO : FREE);
    if (p === "/api/search" || p === "/api/similar") { try { const r = await fetch(PROD + p + url.search); return route.fulfill({ status: r.status, contentType: "application/json", body: await r.text() }); } catch { return json(route, { results: [] }); } }
    if (p === "/api/batches" && url.searchParams.get("resource") === "buyer") return url.searchParams.get("code") === "0123456789abcdef0123456789abcdef" ? json(route, { order: BUYER }) : json(route, { code: "not_found" }, 404);
    if (p === "/api/batches" && url.searchParams.get("resource") === "orders") return plan === "pro" ? json(route, { orders: empty ? [] : ORDERS() }) : json(route, { code: "feature_locked", feature: "orders" }, 403);
    if (p === "/api/batches") return json(route, { batches: empty ? [] : BATCHES() });
    if (p === "/api/inventory") return json(route, { items: empty ? [] : INVENTORY });
    if (p === "/api/checkins") return json(route, { patterns: { woody: { day: 30, min: 21, max: 34, batches: 3 } }, locked: plan !== "pro" });
    if (p === "/api/ai") return json(route, { kind: "picks", intro: "", picks, shelf: [] });
    if (p === "/api/account") return json(route, {});
    return json(route, {});
  });
}


const browser = await chromium.launch();
const out = [];
const S375 = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const S1280 = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
async function open(path, { size = S375, theme = "light", locale = "en", reduce = true, ...opts } = {}) {
  const ctx = await browser.newContext({ ...size, serviceWorkers: "block", reducedMotion: reduce ? "reduce" : "no-preference", colorScheme: theme });
  const page = await ctx.newPage();
  await prep(page, { locale, theme, ...opts });
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  return { ctx, page };
}
async function axe(page, include) {
  const b = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]);
  if (include) b.include(include);
  return (await b.analyze()).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 5).map((x) => `${x.target.join(" ")} :: ${(x.failureSummary || "").split("\n").slice(1, 2).join("").slice(0, 140)}`) }));
}
async function step(name, fn) {
  try { const r = await fn(); out.push({ name, ...r }); process.stdout.write("."); } catch (e) { out.push({ name, error: e.message.slice(0, 300) }); process.stdout.write("x"); }
}

// 1. Search detail in both themes (hard-coded pale colours in PerfumeSearch.jsx)
for (const theme of ["light", "dark"]) for (const [sz, size] of [["375", S375], ["1280", S1280]]) await step(`search-detail-${theme}-${sz}`, async () => {
  const { ctx, page } = await open("/app/search", { size, theme });
  await page.getByRole("combobox").first().fill("oud").catch(() => page.locator("#search-input").fill("oud"));
  await page.waitForTimeout(2500);
  const first = page.locator("[role=option], [data-result], ul li button").first();
  await first.click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/search-detail__en-${theme}__${sz}.jpg`, type: "jpeg", quality: 72, fullPage: true });
  const r = { axe: await axe(page) }; await ctx.close(); return r;
});

// 2. Phone More sheet and the upgrade sheet
for (const theme of ["light", "dark"]) await step(`more-sheet-${theme}`, async () => {
  const { ctx, page } = await open("/bench", { theme });
  await page.getByRole("navigation", { name: /App menu/i }).getByRole("button").last().click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/more-sheet__en-${theme}__375.jpg`, type: "jpeg", quality: 72 });
  const sizes = await page.evaluate(() => [...document.querySelectorAll("dialog[open] a, dialog[open] button, [role=dialog] a, [role=dialog] button")].map((e) => { const r = e.getBoundingClientRect(); return `${(e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 24)} ${Math.round(r.width)}x${Math.round(r.height)} @${Math.round(r.top)}`; }));
  const r = { sizes, axe: await axe(page) }; await ctx.close(); return r;
});
for (const theme of ["light", "dark"]) await step(`upgrade-sheet-${theme}`, async () => {
  const { ctx, page } = await open("/bench", { theme, plan: "free" });
  await page.locator("[data-plan]").first().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/upgrade-sheet__en-${theme}__375.jpg`, type: "jpeg", quality: 72 });
  const r = { axe: await axe(page) }; await ctx.close(); return r;
});

// 3. Desktop: account menu and More drop-down
await step("desktop-menus", async () => {
  const { ctx, page } = await open("/bench", { size: S1280 });
  await page.locator("[data-more]").first().click(); await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/more-dropdown__en-light__1280.jpg`, type: "jpeg", quality: 72 });
  const a1 = await axe(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Account and settings/i }).click(); await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/account-menu__en-light__1280.jpg`, type: "jpeg", quality: 72 });
  const r = { a1, a2: await axe(page) }; await ctx.close(); return r;
});

// 4. Keyboard path on the Bench (desktop and phone): first 40 stops, ring visible?
for (const [sz, size] of [["1280", S1280], ["375", S375]]) await step(`bench-keyboard-${sz}`, async () => {
  const { ctx, page } = await open("/bench", { size });
  const stops = [];
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press("Tab");
    stops.push(await page.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return "body";
      const s = getComputedStyle(el); const r = el.getBoundingClientRect();
      const wrap = el.closest(".focus-within\\:outline");
      const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2) || /0px 0px 0px [2-9]/.test(s.boxShadow) || !!wrap;
      const name = (el.getAttribute("aria-label") || el.labels?.[0]?.innerText || el.innerText || el.placeholder || el.tagName).trim().replace(/\s+/g, " ").slice(0, 36);
      return `${ring ? "RING" : "NONE"} ${el.tagName.toLowerCase()}${el.type ? "[" + el.type + "]" : ""} "${name}" ${Math.round(r.width)}x${Math.round(r.height)} y=${Math.round(r.top)}${r.bottom < 0 || r.top > innerHeight ? " OFFSCREEN" : ""}`;
    }));
  }
  await ctx.close(); return { stops };
});

// 5. Bench at 375: where the main actions land (thumb reach), and the pinned strip
await step("bench-thumb", async () => {
  const { ctx, page } = await open("/bench");
  await page.locator("input").first().fill("Oud Nights");
  const r = await page.evaluate(() => {
    const pick = (re) => [...document.querySelectorAll("button, a")].filter((b) => re.test(b.innerText || "")).map((b) => { const r = b.getBoundingClientRect(); return `${b.innerText.trim().slice(0, 30)} top=${Math.round(r.top + scrollY)} h=${Math.round(r.height)}`; });
    return { log: pick(/^Log/), save: pick(/Save formula/), pour: pick(/Pour along/), page: document.documentElement.scrollHeight };
  });
  await page.screenshot({ path: `${OUT}/bench-filled__en-light__375.jpg`, type: "jpeg", quality: 72, fullPage: true });
  await ctx.close(); return r;
});

// 6. Motion on (no reduced motion): CLS and long frames on Bench and Journal at 375
for (const path of ["/bench", "/journal", "/"]) await step(`motion-on-${path}`, async () => {
  const { ctx, page } = await open(path, { reduce: false });
  await page.mouse.wheel(0, 1600); await page.waitForTimeout(800);
  const r = await page.evaluate(() => ({ cls: Math.round(window.__cls * 1000) / 1000, anims: document.getAnimations().map((a) => `${a.animationName || a.constructor.name}:${a.effect?.getTiming?.().duration}`).slice(0, 12) }));
  await ctx.close(); return r;
});

await browser.close();
writeFileSync(`${OUT}/interactions.json`, JSON.stringify(out, null, 1));
console.log(`\n${out.length} steps`);
