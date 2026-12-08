import React, { useEffect, useState } from "react";
import { Link } from "../motion";
import { BrandMark } from "./FlaconMark";
import FlaconMark from "./FlaconMark";
import ThemeToggle from "./ThemeToggle";
import { IconBalance, IconBook, IconBookmark, IconCart, IconCrosshair, IconDrop, IconFlacon, IconFlameTriangle, IconHourglass, IconNotebook, IconSeal } from "./icons";
import { COLORS } from "../lib/theme";
import { useI18n } from "../i18n/I18nProvider";
import { cartCount } from "../lib/shop/cart";
import { useCart } from "../lib/shop/useCart";

// Header and footer shared by the public site and the app. No Supabase or
// app imports: public pages are prerendered with it. `zone` says which side
// of the /app line we are on — links that cross it are full page loads.
const site = (locale, p) => (locale === "ar" ? `/ar${p === "/" ? "" : p}` : p);

// Is a sign-in saved on this device? Read after hydration (the prerender says "Sign in"),
// from the key the auth client writes, without importing it.
function useSignedInHere() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try { setOn(Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k))); } catch { /* storage blocked: stay "Sign in" */ }
  }, []);
  return on;
}

function NavLink({ to, cross, active, icon: I, children }) {
  const style = { color: active ? COLORS.forest : COLORS.ink };
  const cls = "kx-site-tab relative inline-flex items-center gap-2 min-h-[44px] text-sm whitespace-nowrap hover:opacity-80";
  // The active room's underline is its own element so a route change can slide it (src/motion).
  const body = <>{I && <I size={18} />}<span>{children}</span><span aria-hidden="true" data-mo-ind="site" data-on={active ? "" : undefined} className="absolute inset-x-0 bottom-0 h-px" style={{ background: active ? COLORS.forest : "transparent" }} /></>;
  return cross
    ? <a href={to} className={cls} style={style} aria-current={active ? "page" : undefined}>{body}</a>
    : <Link to={to} className={cls} style={style} aria-current={active ? "page" : undefined}>{body}</Link>;
}

/**
 * @param {{ zone: "site" | "app", active?: "guides"|"calculator"|"journal"|"pricing"|"wardrobe"|"atlas"|"salon"|"nose"|"shop", wardrobe?: boolean, atlas?: boolean, salon?: boolean, nose?: boolean, shop?: boolean, marketing?: boolean, language: React.ReactNode, extra?: React.ReactNode, badge?: React.ReactNode }} p
 */
export function SiteHeader({ zone, active, language, extra, badge, wardrobe = false, atlas = false, salon = false, nose = false, shop = false, marketing = false }) {
  const { t, locale } = useI18n();
  const cart = useCart();
  const inCart = shop ? cartCount(cart) : 0;
  const inApp = zone === "app";
  const signedIn = useSignedInHere();
  return (
    <header data-mo-chrome="header" className="w-full" style={{ borderBottom: `1px solid ${COLORS.line}` }}>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14 py-3 flex flex-wrap items-center gap-x-8 gap-y-1">
        {inApp
          ? <a href={site(locale, "/")} aria-label={t("site.nav.home")} className="me-auto"><BrandMark locale={locale} sub={t("brandTagline")} signature={t("brandSignature")} /></a>
          : <Link to={site(locale, "/")} aria-label={t("site.nav.home")} className="me-auto"><BrandMark locale={locale} tagline={!marketing} sub={t("brandTagline")} signature={t("brandSignature")} /></Link>}
        {marketing && <div className="sm:order-last">{language}</div>}
        {/* The plan badge stays visible on phones, where the menu is in the bottom bar. */}
        {badge && <div className="md:order-last">{badge}</div>}
        {/* In the app the rooms are AppNav's row; the header keeps the account menu (audit H3). */}
        {inApp ? <div className="hidden md:flex items-center">{extra}</div> : (
        // Under 640 px the links run in one row that scrolls sideways instead of wrapping to two (F31).
        <nav aria-label={t("site.nav.main")} className="flex items-center gap-x-6 gap-y-1 flex-wrap max-sm:flex-nowrap max-sm:w-full max-sm:overflow-x-auto max-sm:gap-x-5 whitespace-nowrap -mx-1 px-1">
          <NavLink to={site(locale, "/library")} cross={inApp} active={active === "guides"} icon={IconBook}>{t("site.nav.guides")}</NavLink>
          <NavLink to="/bench" cross={!inApp} active={active === "calculator"} icon={IconBalance}>{t("site.nav.calculator")}</NavLink>
          <NavLink to={locale === "ar" ? "/ar/journal" : "/journal"} cross={!inApp} active={active === "journal"} icon={IconHourglass}>{t("site.nav.journal")}</NavLink>
          {atlas && <NavLink to="/atlas" cross={!inApp} active={active === "atlas"} icon={IconCrosshair}>{t("site.nav.atlas")}</NavLink>}
          {salon && <NavLink to="/salon" cross={!inApp} active={active === "salon"} icon={IconBookmark}>{t("site.nav.salon")}</NavLink>}
          {nose && <NavLink to="/nose" cross={!inApp} active={active === "nose"} icon={IconDrop}>{t("site.nav.nose")}</NavLink>}
          {wardrobe && <NavLink to="/wardrobe" cross={!inApp} active={active === "wardrobe"} icon={IconFlacon}>{t("site.nav.wardrobe")}</NavLink>}
          {shop && (
            <NavLink to={site(locale, "/shop")} cross={inApp} active={active === "shop"} icon={IconCart}>
              {t("site.nav.shop")}
              {inCart > 0 && <span className="ms-2 inline-flex items-center justify-center min-w-[1.1rem] h-[1.1rem] px-1 text-micro font-semibold leading-none" style={{ background: COLORS.amber, color: COLORS.onAmber }}>
                <span aria-hidden="true">{inCart}</span><span className="sr-only">{t("shop.cart.count", { count: inCart })}</span>
              </span>}
            </NavLink>
          )}
          {!marketing && <NavLink to={site(locale, "/pricing")} cross={inApp} active={active === "pricing"} icon={IconSeal}>{t("site.nav.pricing")}</NavLink>}
          {/* A way back in for returning users (audit M10); the Bench shows sign-in when signed out. */}
          <span data-sign-in={signedIn ? "open" : "in"} className="contents"><NavLink to={site(locale, "/bench")} cross>{t(signedIn ? "site.nav.openBench" : "site.nav.signIn")}</NavLink></span>
          <span aria-hidden="true" className="self-stretch my-3" style={{ borderInlineStart: `1px solid ${COLORS.line}` }} />
          {!marketing && language}
          <ThemeToggle />
          {extra}
        </nav>
        )}
      </div>
    </header>
  );
}

// `safety={false}` on a page that shows the flammability warning itself (the Bench), so it reads once.
export function SiteFooter({ links, safety = true }) {
  const { t } = useI18n();
  return (
    <footer className="kyphira-band w-full mt-16" style={{ background: COLORS.inkBand, color: COLORS.onInk }}>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14 py-12 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <div className="flex gap-4 items-start">
          <FlaconMark size={40} color={COLORS.onInk} />
          <p className="font-serif italic text-lg leading-relaxed max-w-[34em]">{t("site.footer.line")}</p>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          {safety && <p className="flex gap-2 items-start"><IconFlameTriangle size={18} className="mt-0.5" />{t("site.footer.safety")}</p>}
          <p style={{ opacity: 0.85 }}>{t("site.footer.credit")}</p>
          {links && <div className="flex flex-wrap gap-x-5 gap-y-1">{links}</div>}
          <p>{t("site.footer.rights")}</p>
        </div>
      </div>
    </footer>
  );
}
