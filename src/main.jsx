import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { inject } from "@vercel/analytics";
import Root from "./Root";
import { isAppPath } from "./routes";
import { applyFlagLink } from "./lib/flags";
import "./styles/brand-fonts.css";
import "./styles/brand-tokens.css";
import "./index.css";
import "./styles/brand-components.css";
import "./styles/brand-rooms.css";
import "./styles/brand-public.css";
import "./motion/motion.css";
import { initMotion } from "./motion";
import { dirOf } from "./i18n/core";
import { loadCatalog } from "./i18n/catalogs";
import { initialLocale } from "./i18n/I18nProvider";
import { checkForUpdate, CHECK_EVERY_MS } from "./lib/freshness";

// A sign-in link that lands on a public page (Supabase falls back to the
// Site URL when /app isn't an allowed redirect) carries its tokens in the
// hash; public pages never load the auth client, so hand it to the app.
if (!isAppPath(location.pathname) && /(^|[#&])(access_token|error_description)=/.test(location.hash)) {
  location.replace(`/app${location.search}${location.hash}`);
}

// ?flag=wardrobe / ?unflag=wardrobe: try a flagged room on this device.
applyFlagLink(location.search);
initMotion();

const tree = (
  <React.StrictMode>
    <BrowserRouter>
      <Root />
    </BrowserRouter>
  </React.StrictMode>
);

// Public pages arrive prerendered: hydrate them. The app (/app) arrives as an
// empty shell: render it.
const el = document.getElementById("root");
// Arabic is a separate chunk: have it before the first render if this page will need it
// (a failed fetch renders in English rather than not at all).
const explicitArabic = /^\/ar(\/|$)/.test(location.pathname);
const usesSavedLocale = isAppPath(location.pathname) && !/^\/admin(?:\/|$)/.test(location.pathname);
const initialLanguage = explicitArabic ? "ar" : usesSavedLocale ? initialLocale() : "en";
document.documentElement.lang = initialLanguage;
document.documentElement.dir = dirOf(initialLanguage);
loadCatalog(initialLanguage)
  .catch(() => {})
  .then(() => {
    const html = document.documentElement;
    if (html.hasAttribute("data-relocale")) {
      // The English 404 under /ar (scripts/prerender.mjs): draw it in Arabic, then show it.
      el.replaceChildren();
      createRoot(el).render(tree);
      requestAnimationFrame(() => requestAnimationFrame(() => html.removeAttribute("data-relocale")));
    } else if (el.hasChildNodes()) hydrateRoot(el, tree);
    else createRoot(el).render(tree);
  });

// Offline support (built by scripts/build-sw.mjs; production builds only).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

// Stay on the live release (src/lib/freshness.js): check when the page opens
// and whenever the tab comes back (at most once a minute), and reload once
// onto a newer release, never while someone is typing or a sheet is open.
if (import.meta.env.PROD) {
  let last = 0;
  const check = () => {
    if (Date.now() - last < CHECK_EVERY_MS) return;
    last = Date.now();
    checkForUpdate({
      built: import.meta.env.VITE_RELEASE,
      fetchFn: (url, init) => fetch(url, init),
      storage: (() => { try { return sessionStorage; } catch { return null; } })(),
      doc: document,
      reload: () => location.reload(),
      updateWorker: async () => { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); },
    });
  };
  window.addEventListener("load", check);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
}

// Vercel Web Analytics: page views only, no cookies. The URL is sent without
// its hash (a sign-in link briefly carries tokens there) and, inside the app,
// without its query string.
if (import.meta.env.PROD) {
  inject({
    beforeSend(event) {
      const url = new URL(event.url);
      if (/^\/admin(?:\/|$)/.test(url.pathname)) return null;
      url.hash = "";
      if (isAppPath(url.pathname)) url.search = "";
      return { ...event, url: url.toString() };
    },
  });
}
