// Writes every public page as static HTML after `vite build`, so the site is
// readable without JavaScript and crawlable: per-page title, description,
// canonical, hreflang en/ar and Open Graph, plus sitemap.xml and robots.txt.
// The signed-in app (/app) gets the plain shell and renders in the browser.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const DIST = "dist";
const { render, publicPaths, headFor, headHtml, preload } = await import(pathToFileURL(join("dist-ssr", "entry-server.js")).href);
await preload();
const template = readFileSync(join(DIST, "index.html"), "utf8");

for (const marker of ['<html lang="en" dir="ltr">', "<title>Kyphira</title>", '<div id="root"></div>']) {
  if (!template.includes(marker)) throw new Error(`prerender: index.html no longer contains ${marker}`);
}

function write(file, html) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const assets = readdirSync(join(DIST, "assets"));
const displayFonts = { en: "BricolageGrotesque", ar: "Lalezar-Regular" };

function displayPreload(locale) {
  const prefix = displayFonts[locale];
  const file = assets.find((name) => name.startsWith(prefix) && name.endsWith(".woff2"));
  if (!file) throw new Error(`prerender: no built display font starting ${prefix}`);
  return `<link rel="preload" href="/assets/${file}" as="font" type="font/woff2" crossorigin />`;
}

const arabicHead = assets
  .filter((file) => /^ar-.*\.js$/.test(file))
  .map((file) => `<link rel="modulepreload" href="/assets/${file}" crossorigin />`)
  .join("\n    ");

// The photo hero (imagery flag, src/site/Imagery.jsx) is the home page's largest
// paint: start it from the head, before the fonts, at the width the page will pick.
const heroMedia = JSON.parse(readFileSync("src/site/media.json", "utf8")).photos.hero;
const heroPreload = heroMedia
  ? `<link rel="preload" as="image" type="image/avif" fetchpriority="high" imagesizes="(max-width: 1023px) 215vw, 100vw" imagesrcset="${heroMedia.widths.map((w) => `/media/hero-${w}.avif ${w}w`).join(", ")}" />\n    `
  : "";

function page(url, head) {
  const body = render(url);
  const hero = heroPreload && body.includes("/media/hero-") ? heroPreload : "";
  return template
    .replace('<html lang="en" dir="ltr">', `<html lang="${head.locale}" dir="${head.dir}">`)
    .replace("<title>Kyphira</title>", `${hero}${displayPreload(head.locale)}\n    ${head.locale === "ar" ? `${arabicHead}\n    ` : ""}${headHtml(head)}`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

// The app shell first: index.html is about to become the prerendered home.
write(join(DIST, "app", "index.html"), template.replace("<title>Kyphira</title>", '<title>Kyphira</title>\n    <meta name="robots" content="noindex" />'));

const paths = publicPaths();
for (const url of paths) {
  const head = headFor(url);
  write(url === "/" ? join(DIST, "index.html") : join(DIST, url, "index.html"), page(url, head));
}

// Not-found page for any other URL (Vercel serves 404.html).
const notFound = { ...headFor("/"), title: "Page not found — Kyphira" };
// It is prerendered in English; under /ar it is drawn fresh in Arabic, hidden until
// then (hydrating the English markup as Arabic failed and shifted the page).
const relocale = `<script>if(/^\\/ar(\\/|$)/.test(location.pathname)){var h=document.documentElement;h.lang="ar";h.dir="rtl";h.setAttribute("data-relocale","")}</script><style>html[data-relocale] #root{visibility:hidden}</style>`;
write(join(DIST, "404.html"), page("/this-page-does-not-exist", notFound).replace("<head>", `<head>\n    <meta name="robots" content="noindex" />\n    ${relocale}`));

const site = headFor("/").canonical.replace(/\/$/, "");
const today = new Date().toISOString().slice(0, 10);
const entries = paths.filter((p) => !p.startsWith("/ar") && !headFor(p).noindex).map((p) => {
  const h = headFor(p);
  const alt = Object.entries(h.alternates).map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${href}" />`).join("\n");
  const both = [h.alternates.en, h.alternates.ar].filter(Boolean); // no Arabic draft guides
  return both.map((loc) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n${alt}\n  </url>`).join("\n");
});
write(join(DIST, "sitemap-pages.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join("\n")}\n</urlset>\n`);
// The sitemap index: the pages above, written now, and the shared recipes,
// listed live by api/recipe.ts (they change between builds).
write(join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap><loc>${site}/sitemap-pages.xml</loc><lastmod>${today}</lastmod></sitemap>\n  <sitemap><loc>${site}/sitemap-recipes.xml</loc></sitemap>\n</sitemapindex>\n`);
write(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /bench\nDisallow: /journal\nDisallow: /ar/journal\nDisallow: /ar/bench\nDisallow: /api/\n\nSitemap: ${site}/sitemap.xml\n`);

// The shared-recipe stylesheet has a stable URL. Resolve Vite's asset URLs
// against the original CSS directory before moving it under /r-assets/.
const siteCss = assets.filter((file) => /^index-.*\.css$/.test(file));
if (siteCss.length !== 1) throw new Error(`prerender: expected one index-*.css, found ${siteCss.length}`);
const recipeCss = readFileSync(join(DIST, "assets", siteCss[0]), "utf8");
write(join(DIST, "r-assets", "site.css"), recipeCss.replace(/url\((["']?)\.\//g, "url($1/assets/"));

console.log(`prerender: ${paths.length} pages, sitemap index, robots.txt, 404.html, app shell, recipe stylesheet`);
