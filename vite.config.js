import { defineConfig, loadEnv } from "vite";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { INKS } from "./src/brand-tokens.js";

// Error reports carry the build they came from (the Vercel commit, short).
process.env.VITE_RELEASE ??= (process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7);

// The home page's scroll scene (the `compounding` flag). A build that shows it
// prerenders it, so it is part of the page; any other build keeps the scene out
// of the first script and loads it only if a device switches it on. With `home2`
// on, Home2 replaces the page the scene is on, so it is never shown.
const scene = (file) => fileURLToPath(new URL(`./src/site/compounding/${file}`, import.meta.url));

const flag = (mode, name) => loadEnv(mode, process.cwd(), "VITE_")[`VITE_FLAG_${name}`] === "1"; // .env files and the shell
export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      "@compounding-scene": scene(flag(mode, "COMPOUNDING") && !flag(mode, "HOME2") ? "entry.on.jsx" : "entry.off.jsx"),
    },
  },
  plugins: [
    react(),
    {
      name: "kyphira-theme-color",
      transformIndexHtml() {
        return [{ tag: "meta", attrs: { name: "theme-color", content: INKS.cobalt }, injectTo: "head" }];
      },
    },
  ],
  build: {
    rollupOptions: {
      // Room motion's GSAP: core and the two plugins are separate chunks, named gsap-*, which the bundle check and the service worker key on.
      output: {
        manualChunks: (id) => {
          if (!id.includes("node_modules/gsap/")) return undefined;
          if (/\/(ScrollTrigger|ScrollTrigger\.min)\.js$|\/dist\/ScrollTrigger/.test(id)) return "gsap-scrolltrigger";
          if (/\/Flip\.js$|\/dist\/Flip/.test(id)) return "gsap-flip";
          return "gsap";
        },
      },
    },
  },
  test: {
    include: ["src/**/*.test.{js,jsx,ts}", "api/**/*.test.ts"],
    environment: "node",
    // The calculation core must stay fully tested: every line and branch.
    coverage: {
      provider: "v8",
      include: ["src/lib/calc/**"],
      exclude: ["**/*.test.*", "src/lib/calc/types.ts", "src/lib/calc/index.ts"],
      thresholds: { lines: 100, branches: 100, functions: 100, statements: 100 },
    },
  },
}));
