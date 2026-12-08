// Run with CHROMIUM_PATH set to an installed Chromium, or install Playwright Chromium.
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { BRAND } from "../src/brand.js";
import { INKS } from "../src/brand-tokens.js";

const data = async (file, type) => `data:${type};base64,${(await readFile(file)).toString("base64")}`;
const [mark, brico, lalezar] = await Promise.all([
  data("brand/logo/mark/Kyphira-Mark_Reversed.svg", "image/svg+xml"),
  data("brand/fonts/web/BricolageGrotesque[opsz,wdth,wght].woff2", "font/woff2"),
  data("brand/fonts/web/Lalezar-Regular.woff2", "font/woff2"),
]);

await mkdir("public/og", { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const locale of ["en", "ar"]) {
    const rtl = locale === "ar";
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.setContent(`<!doctype html>
      <html lang="${locale}" dir="${rtl ? "rtl" : "ltr"}">
      <title>Kyphira</title>
      <style>
        @font-face { font-family: Bricolage; src: url(${brico}); font-weight: 200 800; }
        @font-face { font-family: Lalezar; src: url(${lalezar}); }
        body { margin: 0; background: ${INKS.cobalt}; color: ${INKS.enamel}; display: grid; min-height: 100vh; place-content: center; justify-items: center; gap: 40px; }
        img { width: 192px; height: 160px; }
        h1 { margin: 0; font: ${rtl ? "400 86px Lalezar" : "800 88px Bricolage"}; letter-spacing: ${rtl ? "normal" : "-.05em"}; }
      </style>
      <img src="${mark}" alt="" />
      <h1>${BRAND.identityTagline[locale]}</h1>
      </html>`);
    await page.evaluate(() => globalThis.document.fonts.ready);
    await page.screenshot({ path: `public/og/kyphira-${locale}.png` });
    await page.close();
  }
} finally {
  await browser.close();
}
