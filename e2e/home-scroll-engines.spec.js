import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "no-preference", serviceWorkers: "block" });

const pins = [
  { name: "origin", marks: [".og-meter i"], kind: "scale", expected: [[0], [0.5], [1]] },
  { name: "weigh", marks: [".wg-oil", ".wg-alc", ".wg-tot"], kind: "opacity", expected: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  { name: "days", marks: [".nd-fill"], kind: "scale", expected: [[0], [0.5], [1]] },
];

for (const locale of ["en", "ar"]) {
  for (const forceFallback of [false, true]) {
    test(`${locale}: pinned scenes at 0, 50 and 100 percent (${forceFallback ? "forced fallback" : "engine default"})`, async ({ page }, info) => {
      test.skip(!["firefox", "iphone"].includes(info.project.name), "run with the Firefox and WebKit configs");
      test.setTimeout(60_000);
      await page.setViewportSize({ width: 375, height: 812 });
      await page.addInitScript((forced) => {
        for (const flag of ["motion", "compounding", "ambient", "imagery"]) localStorage.setItem(`kyphira.flag.${flag}`, "1");
        localStorage.setItem("kyphira.ambientStopped", "1");
        sessionStorage.setItem("kyphira.intro", "1");
        Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 });
        if (forced) {
          const supports = CSS.supports.bind(CSS);
          CSS.supports = (...args) => args[0].startsWith("animation-timeline:") ? false : supports(...args);
        }
      }, forceFallback);

      if (forceFallback) {
        // An older browser also rejects the CSS feature query, not just the JS check.
        await page.route("**/*.css", async (route) => {
          const response = await route.fetch();
          const css = (await response.text()).replace(
            /@supports\s*\(animation-timeline\s*:\s*view\(\)\)/g,
            "@supports (width: unsupported)",
          );
          await route.fulfill({ response, body: css });
        });
      }
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(locale === "ar" ? "/ar" : "/");
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      const scene = page.locator("[data-compounding]");
      const native = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
      if (native) await expect(scene).not.toHaveAttribute("data-fallback");
      else await expect(scene).toHaveAttribute("data-fallback", "");

      for (const pin of pins) {
        const section = scene.locator(`[data-stage="${pin.name}"]`);
        await expect(section).toBeVisible();
        // Start, middle and end, then reverse to make sure scroll direction does not leave stale animation state.
        for (const [i, n] of [0, 1, 2, 1, 0].entries()) {
          await expect.poll(() => section.evaluate(async (el, { marks, kind, fraction }) => {
            const rect = el.getBoundingClientRect();
            window.scrollTo(0, Math.round(rect.top + window.scrollY + (rect.height - innerHeight) * fraction));
            // WebKit can reposition the scroll anchor as media above the pin finishes sizing.
            // Recalculate against the live pin until its position and its marks agree.
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const values = marks.map((selector) => {
              const style = getComputedStyle(el.querySelector(selector));
              const value = kind === "opacity" ? Number(style.opacity) : new DOMMatrixReadOnly(style.transform).a;
              return Math.round(value * 10) / 10;
            });
            const r = el.getBoundingClientRect();
            return { values, progress: Math.max(0, Math.min(100, Math.round(-r.top / (r.height - innerHeight) * 100))) };
          }, { ...pin, fraction: n / 2 }), { message: `${pin.name} at ${n * 50}%` }).toEqual({ values: pin.expected[n], progress: n * 50 });
          // Snapshot the forward frames. The reverse pass still checks the presentation.
          if (process.env.PHASE5_CAPTURE && i < 3) {
            const name = `${info.project.name}-${locale}-${forceFallback ? "forced" : native ? "native" : "fallback"}-${pin.name}-${n * 50}.jpg`;
            await page.screenshot({ path: info.outputPath(name), type: "jpeg", quality: 84 });
          }
        }
      }
      expect(errors).toEqual([]);
    });
  }
}
