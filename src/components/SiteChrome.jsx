import React, { useEffect, useState } from "react";
import { Link } from "../motion";
import { BrandMark } from "./FlaconMark";
import FlaconMark from "./FlaconMark";
import ThemeToggle from "./ThemeToggle";
import { IconArrow, IconClose, IconBookmark, IconCart, IconCrosshair, IconDrop, IconFlacon, IconFlameTriangle, IconSeal } from "./icons";
import { COLORS } from "../lib/theme";
import { BRAND } from "../brand";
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
  const Component = cross ? "a" : Link;
  return (
    <Component {...(cross ? { href: to } : { to })} className="kx-site-tab k-public-nav-link" aria-current={active ? "page" : undefined}>
      {I && <I size={18} />}
      <span>{children}</span>
      {active && <span aria-hidden="true" data-mo-ind="site" data-on="" className="k-public-nav-indicator" />}
    </Component>
  );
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
  const menu = React.useRef(null);
  if (inApp) {
    return (
      <header data-mo-chrome="header" className="w-full" style={{ borderBottom: `1px solid ${COLORS.line}` }}>
        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14 py-3 flex flex-wrap items-center gap-x-8 gap-y-1">
          <a href={site(locale, "/")} aria-label={t("site.nav.home")} className="me-auto"><BrandMark locale={locale} height={26} sub={BRAND.identityTagline[locale]} signature={t("brandSignature")} /></a>
          {/* The room's title, shown on phones once its large title has scrolled away (flag "iosui"; src/lib/iosChrome.js). */}
          <span data-ios-title="" aria-hidden="true" className="kx-ios-title" />
          {badge && <div className="md:order-last">{badge}</div>}
          <div className="hidden md:flex items-center">{extra}</div>
        </div>
      </header>
    );
  }

  return (
    <header data-mo-chrome="header" className="k-public-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu.current.open) {
          menu.current.open = false;
          menu.current.querySelector("summary").focus();
        }
      }}
      onClick={(event) => {
        if (event.target.closest("a")) menu.current.open = false;
      }}>
      <div className="k-public-header-inner max-w-[1440px] mx-auto px-4 sm:px-8">
        <Link to={site(locale, "/")} aria-label={t("site.nav.home")} className="k-public-header-brand">
          <BrandMark locale={locale} height={36} tagline={false} />
        </Link>
        <details ref={menu} className="k-public-menu">
          <summary aria-label={t("site.nav.main")} aria-controls="public-links">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2"><path d="M2 7h16M2 13h16" /></svg>
            <IconClose size={20} />
          </summary>
        </details>
        <nav aria-label={t("site.nav.main")} className="k-public-nav">
          <div id="public-links" className="k-public-rail">
            <NavLink to={site(locale, "/library")} active={active === "guides"}>{t("site.nav.guides")}</NavLink>
            <NavLink to={site(locale, "/bench")} cross active={active === "calculator"}>{t("site.nav.calculator")}</NavLink>
            <NavLink to={site(locale, "/journal")} cross active={active === "journal"}>{t("site.nav.journal")}</NavLink>
            <NavLink to={`${site(locale, "/")}#rooms`} cross>{t("site.nav.rooms")}</NavLink>
            {atlas && <NavLink to="/atlas" cross active={active === "atlas"} icon={IconCrosshair}>{t("site.nav.atlas")}</NavLink>}
            {salon && <NavLink to="/salon" cross active={active === "salon"} icon={IconBookmark}>{t("site.nav.salon")}</NavLink>}
            {nose && <NavLink to="/nose" cross active={active === "nose"} icon={IconDrop}>{t("site.nav.nose")}</NavLink>}
            {wardrobe && <NavLink to="/wardrobe" cross active={active === "wardrobe"} icon={IconFlacon}>{t("site.nav.wardrobe")}</NavLink>}
            {shop && (
              <NavLink to={site(locale, "/shop")} active={active === "shop"} icon={IconCart}>
                {t("site.nav.shop")}
                {inCart > 0 && <span className="ms-2 inline-flex items-center justify-center min-w-[1.1rem] h-[1.1rem] px-1 text-micro font-semibold leading-none" style={{ background: COLORS.amber, color: COLORS.onAmber }}>
                  <span aria-hidden="true">{inCart}</span><span className="sr-only">{t("shop.cart.count", { count: inCart })}</span>
                </span>}
              </NavLink>
            )}
            {!marketing && <NavLink to={site(locale, "/pricing")} active={active === "pricing"} icon={IconSeal}>{t("site.nav.pricing")}</NavLink>}
          </div>
          <div className="k-public-language" dir="ltr">
            <span lang={locale}>{locale === "en" ? "EN" : "ع"}</span>
            {language}
          </div>
          <ThemeToggle compact />
          {extra}
          {!signedIn && <a className="k-public-signin" href={site(locale, "/bench")}>{t("site.nav.signIn")}</a>}
          <a className="k-public-action" href={site(locale, "/bench")}>
            {t("site.nav.openBench")} <IconArrow size={18} />
          </a>
        </nav>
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
