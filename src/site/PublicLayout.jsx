import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Link, PageTransition, Progress } from "../motion";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { COLORS } from "../lib/theme";
import { flagOn } from "../lib/flags";
import { useI18n } from "../i18n/I18nProvider";
import { headFor, localePath, parsePath } from "./meta";

// Keeps <title> and the description in step on client-side navigation. The
// full head (canonical, hreflang, Open Graph) is written by the prerender.
function usePageHead() {
  const { pathname } = useLocation();
  useEffect(() => {
    const head = headFor(pathname);
    if (!head) return;
    document.title = head.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", head.description);
  }, [pathname]);
}

export default function PublicLayout({ children }) {
  const { t, locale } = useI18n();
  const { pathname } = useLocation();
  usePageHead();
  const { path } = parsePath(pathname);
  const other = locale === "ar" ? "en" : "ar";
  const to = (p) => localePath(locale, p);

  const active = path.startsWith("/library") ? "guides" : path.startsWith("/pricing") ? "pricing" : path.startsWith("/shop") ? "shop" : undefined;

  const marketing = path === "/" || path === "/about";

  return (
    <div data-room-interactions={active === "guides" ? "" : undefined} className="min-h-screen flex flex-col" style={{ backgroundColor: COLORS.paper, color: COLORS.ink }}>
      <Progress />
      <SiteHeader zone="site" active={active} marketing={marketing} shop={flagOn("shop")} language={
        <Link to={localePath(other, path)} lang={other} hrefLang={other} title={t("site.nav.languageLabel")}
          className="text-sm min-h-[44px] inline-flex items-center hover:underline underline-offset-4" style={{ color: COLORS.ink }}>
          {t("site.nav.language")}
        </Link>
      } />

      <PageTransition as="main" className="flex-1 w-full">{children}</PageTransition>

      {/* Only the home page (its live calculator) carries the footer's flammability line (audit M9);
          blending guides and recipe pages show their own safety notice. */}
      <SiteFooter safety={path === "/"} links={<>
        <Link to={to("/about")} className="hover:underline underline-offset-4 min-h-[44px] inline-flex items-center">{t("site.aboutNav")}</Link>
        <Link to={to("/privacy")} className="hover:underline underline-offset-4 min-h-[44px] inline-flex items-center">{t("site.nav.privacy")}</Link>
        <Link to={to("/terms")} className="hover:underline underline-offset-4 min-h-[44px] inline-flex items-center">{t("site.nav.terms")}</Link>
      </>} />
    </div>
  );
}
