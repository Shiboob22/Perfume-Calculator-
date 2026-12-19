// Shared by the signed-in specs that run against a fake API: a fake
// session, and JSON answers. Nothing here reaches a real project.
export const USER = { id: "00000000-0000-4000-8000-000000000001", email: "e2e@example.test", aud: "authenticated", role: "authenticated" };

export const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

// A signed-in session for whatever Supabase project the build points at:
// the auth client reads it from localStorage under sb-<ref>-auth-token.
export async function signIn(page) {
  await page.addInitScript((user) => {
    const session = JSON.stringify({
      access_token: "e2e-access-token", token_type: "bearer", expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "e2e-refresh-token", user,
    });
    const getItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      return /^sb-.+-auth-token$/.test(key) ? session : getItem.call(this, key);
    };
  }, USER);
}

// Phones fold a Journal batch page's sections under their titles (audit H5): open them all.
export async function unfold(page) {
  await page.locator("[data-record]").waitFor({ state: "attached" });
  const closed = page.locator("details[data-fold]:not([open]) > summary");
  while (await closed.count()) await closed.first().click();
}

export async function openPublicMenu(page) {
  const toggle = page.locator(".k-public-menu:not([open]) summary");
  if (await toggle.isVisible()) await toggle.click();
}
