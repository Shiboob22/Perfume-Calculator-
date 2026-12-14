// URL layout for the signed-in app and the public library. No imports: the
// router, the build scripts and the tests all read it.
//
// Kyphira's rooms: The Bench lives at /bench (calculator); the Journal (the
// rest tracker, and every batch's record since the Batch history page was
// retired) at /journal and /ar/journal; the Bench also answers at /ar/bench
// (the Arabic invite link); The Wardrobe at /wardrobe and the Atlas at /atlas
// and the Salon at /salon and the Nose at /nose (all behind flags, see
// lib/flags.js); the rest of the app tabs stay under /app/<tab> until their
// own rooms are built. The Library replaces /guides.

// Paths that serve the signed-in app shell.
export const APP_PREFIXES = ["/admin", "/app", "/bench", "/journal", "/ar/journal", "/ar/bench", "/ar/bench/orders", "/wardrobe", "/atlas", "/salon", "/nose"];

export function isAppPath(pathname) {
  return APP_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

// The URL of an app tab.
export function tabPath(id) {
  if (id === "calculator") return "/bench";
  if (id === "orders") return "/bench/orders";
  if (id === "journal") return "/journal";
  if (id === "wardrobe") return "/wardrobe";
  if (id === "atlas") return "/atlas";
  if (id === "salon") return "/salon";
  if (id === "nose") return "/nose";
  return `/app/${id}`;
}

// The app tab (or page) a URL shows. `param` is the :tab segment of /app/:tab.
export function tabFromPath(pathname, param) {
  if (pathname === "/bench" || pathname === "/ar/bench") return "calculator";
  if (pathname === "/bench/journal") return "journal";
  if (pathname === "/bench/orders" || pathname === "/ar/bench/orders") return "orders";
  if (pathname === "/journal" || pathname === "/ar/journal") return "journal";
  if (pathname === "/wardrobe" || pathname.startsWith("/wardrobe/")) return "wardrobe";
  if (pathname === "/atlas" || pathname.startsWith("/atlas/")) return "atlas";
  if (pathname === "/salon" || pathname.startsWith("/salon/")) return "salon";
  if (pathname === "/nose") return "nose";
  return param;
}

// Old address → new address (permanent). Query strings are kept by the
// platform. Mirrored in vercel.json "redirects" and scripts/serve-dist.mjs;
// src/routes.test.js checks the three agree.
export const REDIRECTS = [
  { source: "/app/calculator", destination: "/bench" },
  { source: "/app/batches", destination: "/journal" },
  { source: "/bench/journal", destination: "/journal" },
  { source: "/guides", destination: "/library" },
  { source: "/guides/:slug", destination: "/library/:slug" },
  { source: "/ar/guides", destination: "/ar/library" },
  { source: "/ar/guides/:slug", destination: "/ar/library/:slug" },
];
