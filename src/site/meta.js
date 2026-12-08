// Public routes and their <head>: one source for the build-time prerender
// (scripts/prerender.mjs) and for client-side navigation.
import { createTranslator } from "../i18n/core";
import { CATALOGS } from "../i18n/catalogs";
import { GUIDES, guideBySlug } from "../content/guides";
import { LEGAL, LEGAL_PAGES } from "../content/legal";
import { BRAND, brandName } from "../brand.js";


// The canonical origin. Set VITE_SITE_URL once the custom domain exists.
export const SITE_URL = (import.meta.env?.VITE_SITE_URL || BRAND.defaultSiteUrl).replace(/\/$/, "");

// "/library" in Arabic is "/ar/library"; "/" is "/ar".
export function localePath(locale, path) {
  if (locale !== "ar") return path;
  return path === "/" ? "/ar" : `/ar${path}`;
}

// Split "/ar/library/x" into { locale: "ar", path: "/library/x" }.
export function parsePath(pathname) {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/ar") return { locale: "ar", path: "/" };
  if (clean.startsWith("/ar/")) return { locale: "ar", path: clean.slice(3) };
  return { locale: "en", path: clean };
}

// Every public page, in both languages: what the prerender writes out.
export function publicPaths() {
  const base = ["/", "/about", "/pricing", "/library", ...GUIDES.map((g) => `/library/${g.slug}`), ...LEGAL_PAGES.map((p) => `/${p}`)];
  return base.flatMap((p) => [localePath("en", p), localePath("ar", p)]);
}

// Title, description and alternates for a public URL; null for unknown pages.
export function headFor(pathname) {
  const { locale, path } = parsePath(pathname);
  const t = createTranslator(locale, CATALOGS);
  let title;
  let description;
  let type = "website";
  let guideTitle = null;
  let noindex = false;
  // An Arabic guide awaiting the author's review stays reachable (with its
  // draft banner) but out of search: noindex, no hreflang, not in the sitemap.
  let arDraft = false;

  if (path === "/") {
    title = t("site.home.metaTitle");
    description = t("site.home.metaDescription");
  } else if (path === "/about") {
    title = t("site.about.metaTitle");
    description = t("site.about.metaDescription");
  } else if (path === "/pricing") {
    title = t("site.pricing.metaTitle");
    description = t("site.pricing.metaDescription");
  } else if (path === "/library") {
    title = t("site.guides.metaTitle");
    description = t("site.guides.metaDescription");
  } else if (path.startsWith("/library/")) {
    const guide = guideBySlug(path.slice("/library/".length));
    if (!guide) return null;
    const g = guide[locale];
    title = `${g.title} — ${brandName(locale)}`;
    description = g.summary;
    type = "article";
    guideTitle = g.title;
    arDraft = Boolean(guide.ar.needsReview);
    noindex = locale === "ar" && arDraft;
  } else if (path === "/shop" || path.startsWith("/shop/")) {
    title = t("shop.metaTitle");
    description = t("shop.metaDescription");
    noindex = true;
  } else if (LEGAL_PAGES.includes(path.slice(1))) {
    const doc = LEGAL[path.slice(1)];
    title = `${doc[locale].title} — ${brandName(locale)}`;
    description = doc[locale].summary;
    // Drafts are reachable (the footer links them) but kept out of search.
    noindex = doc.draft;
  } else {
    return null;
  }

  const canonical = SITE_URL + localePath(locale, path);
  return {
    guideTitle,
    noindex,
    guidesUrl: SITE_URL + localePath(locale, "/library"),
    guidesLabel: t("site.guides.title"),
    locale,
    dir: locale === "ar" ? "rtl" : "ltr",
    title,
    description,
    type,
    canonical,
    alternates: {
      en: SITE_URL + localePath("en", path),
      ...(arDraft ? {} : { ar: SITE_URL + localePath("ar", path) }),
      "x-default": SITE_URL + localePath("en", path),
    },
  };
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// The <head> tags for a page, as HTML.
export function headHtml(head) {
  const image = `${SITE_URL}/og/kyphira-${head.locale}.png`;
  const imageAlt = BRAND.identityTagline[head.locale];
  return [
    `<title>${esc(head.title)}</title>`,
    ...(head.noindex ? [`<meta name="robots" content="noindex" />`] : []),
    `<meta name="description" content="${esc(head.description)}" />`,
    `<link rel="canonical" href="${esc(head.canonical)}" />`,
    ...Object.entries(head.alternates).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${esc(href)}" />`),
    `<meta property="og:type" content="${head.type}" />`,
    `<meta property="og:title" content="${esc(head.title)}" />`,
    `<meta property="og:description" content="${esc(head.description)}" />`,
    `<meta property="og:url" content="${esc(head.canonical)}" />`,
    `<meta property="og:site_name" content="${BRAND.name}" />`,
    `<meta property="og:locale" content="${head.locale === "ar" ? "ar_EG" : "en_US"}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<meta name="twitter:image:alt" content="${esc(imageAlt)}" />`,
    ...(head.type === "article" ? [`<script type="application/ld+json">${jsonLd(head)}</script>`] : []),
  ].join("\n    ");
}

// Structured data for a guide: the article and its breadcrumb trail.
function jsonLd(head) {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: head.guideTitle,
      description: head.description,
      inLanguage: head.locale,
      url: head.canonical,
      author: { "@type": "Person", name: "Hisham Shiboob" },
      publisher: { "@type": "Organization", name: BRAND.name },
      isPartOf: { "@type": "Book", name: "The Scent Handbook", author: { "@type": "Person", name: "Hisham Shiboob" } },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: head.guidesLabel, item: head.guidesUrl },
        { "@type": "ListItem", position: 2, name: head.guideTitle, item: head.canonical },
      ],
    },
  ];
  // Escape "<" so no text can close the script element.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
