import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import en from "../src/i18n/messages/en.js";
import ar from "../src/i18n/messages/ar.js";
import { USER, json, signIn } from "./helpers.js";

// Research notes (0045, V2 audit item 3, owner 2026-12-06): the Journal's
// Notes view holds notes tied to no batch. Free; written straight to the
// database (RLS), so the fake here is PostgREST. Phone and desktop by project.
test.use({ serviceWorkers: "block" });

const AXE = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];
const FREE = { plan: "free", name: "Free", features: ["cards.download"], batchCap: 25, formulaCap: null, ingredientCap: 3, journalWindow: 3, trial: null, batchesUsed: 0 };

async function app(page, { locale = "en", failSave = false } = {}) {
  const sent = [];
  let notes = [{ id: "n1", about: "Oud Nights, 15% test", body: "Smoky opening.\nSweeter after an hour.", created_at: "2026-12-01T10:00:00Z", updated_at: "2026-12-01T10:00:00Z" }];
  await page.addInitScript(() => localStorage.setItem("kyphira.renameNoticeDismissed", "1"));
  await signIn(page);
  await page.route(/\/(auth|rest)\/v1\//, (route) => {
    const req = route.request();
    const url = req.url();
    if (url.includes("/auth/v1/user")) return json(route, USER);
    if (url.includes("/rest/v1/profiles")) return json(route, [{ locale, default_unit: "ml", default_bottle: 50, digits: "latn", onboarded_at: "2026-10-01T00:00:00Z", bench_tour_at: "2026-10-01T00:00:00Z" }]);
    if (url.includes("/rest/v1/research_notes")) {
      const m = req.method();
      if (m === "GET") return json(route, notes);
      const body = m === "DELETE" ? null : req.postDataJSON();
      sent.push({ method: m, url, body });
      if (failSave && m === "POST") return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "boom" }) });
      if (m === "POST") {
        const row = { id: `n${notes.length + 1}`, ...body, created_at: "2026-12-06T10:00:00Z", updated_at: "2026-12-06T10:00:00Z" };
        notes = [row, ...notes];
        return json(route, row);
      }
      const id = new URL(url).searchParams.get("id")?.replace("eq.", "");
      if (m === "PATCH") {
        notes = notes.map((n) => (n.id === id ? { ...n, ...body } : n));
        return json(route, notes.find((n) => n.id === id));
      }
      notes = notes.filter((n) => n.id !== id);
      return route.fulfill({ status: 204 });
    }
    return json(route, []);
  });
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/me") return json(route, FREE);
    if (url.pathname === "/api/batches") return json(route, { batches: [] });
    return json(route, {});
  });
  return sent;
}

for (const [locale, m] of [["en", en], ["ar", ar]]) {
  test(`${locale}: write, edit and delete a research note with no batches at all`, async ({ page }) => {
    const sent = await app(page, { locale });
    await page.goto(locale === "ar" ? "/ar/journal" : "/journal");
    await page.getByRole("button", { name: m.journal.notes.view.notes, exact: true }).click();
    await expect(page).toHaveURL(/view=notes/);
    const section = page.locator("[data-research-notes]");
    await expect(section.locator("[data-research-note]")).toHaveCount(1);
    await expect(section).toContainText("Sweeter after an hour.");

    const form = section.locator("[data-note-form]").first();
    await form.getByLabel(m.journal.notes.about).fill("Idea");
    await form.getByLabel(m.journal.notes.body).fill("Layer vetiver under the oud.");
    await form.getByRole("button", { name: m.journal.notes.save }).click();
    await expect(section.locator("[data-research-note]")).toHaveCount(2);
    await expect(section.locator("[data-research-note]").first()).toContainText("Layer vetiver under the oud.");
    await expect(form.getByLabel(m.journal.notes.body)).toHaveValue("");
    expect(sent[0]).toMatchObject({ method: "POST", body: { about: "Idea", body: "Layer vetiver under the oud." } });

    const first = section.locator("[data-research-note]").first();
    await first.getByRole("button", { name: m.journal.notes.edit }).click();
    await first.getByLabel(m.journal.notes.body).fill("Layer vetiver under the oud, 2 drops.");
    await first.getByRole("button", { name: m.journal.notes.update }).click();
    await expect(first).toContainText("2 drops.");
    expect(sent[1].method).toBe("PATCH");

    const { violations } = await new AxeBuilder({ page }).include("main").withTags(AXE).analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);

    await first.getByRole("button", { name: m.journal.notes.delete }).click();
    expect(sent).toHaveLength(2);
    await first.getByRole("button", { name: m.journal.notes.confirmDelete }).click();
    await expect(section.locator("[data-research-note]")).toHaveCount(1);
    expect(sent[2].method).toBe("DELETE");

    await page.getByRole("button", { name: m.journal.notes.view.batches, exact: true }).click();
    await expect(page).not.toHaveURL(/view=notes/);
    await expect(page.locator("[data-research-notes]")).toHaveCount(0);
  });
}

test("a failed save keeps the words and says so", async ({ page }) => {
  await app(page, { failSave: true });
  await page.goto("/journal?view=notes");
  const form = page.locator("[data-note-form]").first();
  await form.getByLabel(en.journal.notes.body).fill("Don't lose me.");
  await form.getByRole("button", { name: en.journal.notes.save }).click();
  await expect(form.getByRole("alert")).toHaveText(en.journal.notes.saveFailed);
  await expect(form.getByLabel(en.journal.notes.body)).toHaveValue("Don't lose me.");
});
