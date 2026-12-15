import plugin from "tailwindcss/plugin";
import { COLORS, PALETTES, paletteVars } from "./src/lib/theme.js";
import { brandColorVars } from "./src/brand-tokens.js";
import { motionVars } from "./src/motion/config.js";

const light = paletteVars(PALETTES.light);
const dark = paletteVars(PALETTES.dark);

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // Focus rings in the palette's focus colour, fully opaque (WCAG 1.4.11).
      ringColor: { DEFAULT: COLORS.focus },
      ringOpacity: { DEFAULT: "1" },
      // Kyphira board: 2 px corners everywhere (circles only for the ember and avatars).
      borderRadius: { DEFAULT: "2px" },
      // Motion: Tailwind's own transition and pulse defaults read the same tokens as everything else
      // (src/motion/config.js; docs/redesign/motion/GRAMMAR.md), so `transition` and `animate-pulse` match the rest.
      transitionDuration: { DEFAULT: "var(--mo-fast)", fast: "var(--mo-fast)", base: "var(--mo-base)", slow: "var(--mo-slow)" },
      transitionTimingFunction: { DEFAULT: "var(--mo-ease)", out: "var(--mo-ease)", "in-out": "var(--mo-ease-io)" },
      animation: { pulse: "pulse var(--mo-ambient) var(--mo-ease-io) infinite" },
      // The type scale (audit B1): named sizes instead of arbitrary pixels, with
      // a 12 px floor. Tailwind's own sm (14/20), base (16/24), lg, xl… stay.
      fontSize: {
        micro: ["12px", { lineHeight: "16px" }],      // spaced labels, captions under figures
        caption: ["13px", { lineHeight: "18px" }],    // secondary lines, chips
        prose: ["19px", { lineHeight: "1.7" }],       // the guides' reading text (serif)
        "title-s": ["22px", { lineHeight: "28px" }],  // card titles
        "title-m": ["28px", { lineHeight: "1.2" }],   // sheet headlines
        "figure-s": ["26px", { lineHeight: "1" }],    // compact stepper figure
        figure: ["32px", { lineHeight: "1" }],        // stepper figure, batch number
        "figure-pour": ["clamp(56px, 18vw, 96px)", { lineHeight: "1" }],
        "figure-xl": ["min(6rem, calc((100cqi - 1.75rem) / (var(--pour-digits) * 0.6)))", { lineHeight: "1" }],
      },
      fontFamily: {
        serif: ["var(--k-font-display)"],
        sans: ["var(--k-font-body)"],
        mono: ["var(--k-font-figures)"],
      },
    },
  },
  plugins: [
    // The palettes as CSS custom properties. Light by default; dark when the
    // system asks and the reader hasn't chosen light, or when they chose dark.
    plugin(({ addBase }) => addBase({
      // The motion tokens (src/motion/config.js) ride along; inert until the motion flag is on.
      ":root": { ...brandColorVars, ...light, colorScheme: "light", ...motionVars() },
      "@media (prefers-color-scheme: dark)": { ':root:not([data-theme="light"])': { ...dark, colorScheme: "dark" } },
      ':root[data-theme="dark"]': { ...dark, colorScheme: "dark" },
      // One section in the dark edition whatever the theme: the photo hero (src/site/Imagery.jsx).
      ".kx-dark": { ...dark, colorScheme: "dark" },
    })),
  ],
};
