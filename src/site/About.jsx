import React from "react";
import { Link } from "../motion";
import { BRAND } from "../brand";
import KyphiraLogo from "../components/kx/KyphiraLogo";
import { IconArrow } from "../components/icons";
import { useI18n } from "../i18n/I18nProvider";
import { Photo } from "./Imagery";
import IdentityLines from "./IdentityLines";
import { localePath } from "./meta";

const WRAP = "max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14";

export default function About() {
  const { t, locale } = useI18n();
  const to = (path) => localePath(locale, path);
  return (
    <article>
      <header className="k-room-band k-about-hero">
        <div className={`${WRAP} k-public-section k-about-grid`}>
          <div>
            <IdentityLines />
            <h1 className="k-public-display">{t("site.about.title")}</h1>
            <p className="k-public-lead mt-6">{t("site.about.lead")}</p>
          </div>
          <div className="k-about-mark" aria-hidden="true"><KyphiraLogo height={144} reversed /></div>
        </div>
      </header>
      <div className={`${WRAP} k-public-section k-about-grid`}>
        <section aria-labelledby="about-method">
          <h2 id="about-method" className="k-public-heading">{BRAND.tagline[locale]}</h2>
          <p className="k-public-lead mt-4">{t("site.about.method")}</p>
          <Photo name="kitchen-about" sizes="(min-width: 1024px) 44vw, 92vw" className="mt-6 rounded-[var(--k-radius-card)]" />
          <a href={`${to("/bench")}?ref=about`} className="kx-primary inline-flex items-center gap-2 px-6 min-h-[48px] mt-6 font-semibold">
            {t("site.home.ctaApp")} <IconArrow size={18} />
          </a>
        </section>
        <section className="k-room-receipt p-6 sm:p-8" aria-labelledby="about-books">
          <h2 id="about-books" className="k-public-heading">{t("site.about.booksTitle")}</h2>
          <p className="k-public-lead mt-4">{t("site.about.books")}</p>
          <p className="k-public-lead mt-4">{t("site.home.kyphi.text")}</p>
          <Link to={to("/library")} className="k-public-link inline-flex items-center gap-2 mt-4 min-h-[44px]">
            {t("site.home.ctaGuides")} <IconArrow size={18} />
          </Link>
        </section>
      </div>
    </article>
  );
}
