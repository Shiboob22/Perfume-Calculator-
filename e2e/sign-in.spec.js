import { expect, test } from "@playwright/test";
import ar from "../src/i18n/messages/ar.js";
import en from "../src/i18n/messages/en.js";

test.use({ serviceWorkers: "block" });

for (const [locale, messages] of [["en", en], ["ar", ar]]) {
  test(`${locale} sign-in explains the email link and restores focus after confirmation`, async ({ page }, testInfo) => {
    const { auth } = messages;
    const width = testInfo.project.name === "phone" ? 320 : 1440;
    await page.setViewportSize({ width, height: 900 });
    const path = locale === "ar" ? "/ar/bench" : "/bench";
    let attempts = 0;
    await page.route("**/auth/v1/otp**", (route) => {
      attempts += 1;
      return attempts === 1
        ? route.fulfill({ status: 400, json: { message: "Please try again." } })
        : route.fulfill({ status: 200, json: {} });
    });

    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: auth.heading })).toBeVisible();
    await expect(page.getByRole("button", { name: auth.continueGoogle })).toBeVisible();
    const email = page.getByRole("textbox", { name: auth.emailLabel });
    await expect(email).toHaveAttribute("dir", "ltr");
    await expect(email).toHaveAccessibleDescription(auth.emailHint);

    const example = page.getByRole("complementary", { name: auth.recipeExample });
    if (width === 320) await expect(example).toBeHidden();
    else await expect(example).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    const address = "sign-in@example.test";
    await email.fill(address);
    const send = page.getByRole("button", { name: auth.sendLink });
    await send.click();
    await expect(page.getByRole("alert")).toContainText("Please try again.");
    await expect(email).toHaveValue(address);

    await send.click();
    await expect(page.getByRole("heading", { name: auth.checkInbox })).toBeFocused();
    await expect(page.getByText(address, { exact: true })).toBeVisible();
    await expect(page.getByText(auth.inboxHint)).toBeVisible();

    await page.getByRole("button", { name: auth.useDifferent }).click();
    await expect(email).toBeFocused();
    await expect(email).toHaveValue(address);
    expect(attempts).toBe(2);
  });
}
