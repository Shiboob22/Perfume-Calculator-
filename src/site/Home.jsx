import React from "react";
import { Link, useSmoothScroll } from "../motion";
import { useI18n } from "../i18n/I18nProvider";
import { localePath } from "./meta";
import { Photo } from "./Imagery";
import LiveBench from "./LiveBench";
import IdentityLines from "./IdentityLines";
import { GuideRows } from "./GuideRows";
import Compounding from "@compounding-scene";
import { useCompounding } from "./compounding/useCompounding";
import Ambient, { useAmbient } from "./Ambient";
import { IconArrow, IconBook, IconPlus } from "../components/icons";

const ACTIONS = ["weigh", "pour", "rest"];
const WRAP = "max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14";

export default function Home() {
  const { t, locale } = useI18n();
  const to = (path) => localePath(locale, path);
  const hero = t.raw("site.home.hero");
  const faq = t.raw("site.home.faq");
  const compounding = useCompounding();
  const ambient = useAmbient();
  useSmoothScroll();

  return (
    <div>
      {compounding ? <Compounding /> : (
        <div className="k-public-hero">
          <section className={`${WRAP} k-public-hero-grid`}>
            <div className="min-w-0 lg:self-start lg:pt-10">
              <IdentityLines />
              <h1 className="k-public-display">
                {hero.map((line) => <span key={line}>{line}</span>)}
              </h1>
              <p className="k-public-lead mt-6">{t("site.home.lead")}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                <a href={`${to("/bench")}?ref=home`} className="kx-primary inline-flex items-center gap-2 px-6 min-h-[48px] font-semibold">
                  {t("site.home.ctaApp")} <IconArrow size={18} />
                </a>
                <Link to={to("/library")} className="k-public-link inline-flex items-center gap-2 min-h-[44px]">
                  <IconBook size={18} /> {t("site.home.ctaGuides")}
                </Link>
              </div>
            </div>
            <div className="grid gap-4">
              <Photo name="kitchen-pour" priority sizes="(min-width: 1024px) 46vw, 92vw" className="rounded-[var(--k-radius-card)]" />
              <LiveBench />
            </div>
          </section>
        </div>
      )}

      <section className="k-public-method" aria-labelledby="home-method">
        <div className={`${WRAP} k-public-section`}>
          <h2 id="home-method" className="k-public-heading">{t("site.home.principlesLabel")}</h2>
          <ol className="k-public-steps mt-6">
            {ACTIONS.map((id) => (
              <li key={id}>
                <Photo name={`kitchen-step-${id}`} ratio="4 / 3" sizes="(min-width: 768px) 27vw, 80vw" className="rounded-[var(--k-radius-input)]" />
                <h3>{t(`site.home.steps.${id}.title`)}</h3>
                <p>{t(`site.home.steps.${id}.text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${WRAP} k-public-section`} aria-labelledby="home-library">
        <h2 id="home-library" className="k-public-heading">{t("site.home.guidesTitle")}</h2>
        <p className="k-public-lead mt-2 mb-6">{t("site.home.guidesLead")}</p>
        <GuideRows />
        <Link to={to("/library")} className="k-public-link inline-flex items-center gap-2 mt-4 min-h-[44px]">
          {t("site.home.allGuides")} <IconArrow size={18} />
        </Link>
      </section>

      {!compounding && (
        <section className="k-room-band" aria-labelledby="kyphi-h">
          <div className={`${WRAP} k-public-section k-about-grid`}>
            <div>
              <h2 id="kyphi-h" className="k-public-heading">{t("site.home.kyphi.title")}</h2>
              <p className="k-public-lead mt-2">{t("site.home.kyphi.text")}</p>
              <Link to={to("/about")} className="k-public-band-link inline-flex items-center gap-2 mt-4 min-h-[44px]">
                {t("site.aboutNav")} <IconArrow size={18} />
              </Link>
              {ambient && <Ambient />}
            </div>
            <Photo name="kitchen-library" ratio="4 / 3" sizes="(min-width: 1024px) 44vw, 92vw" className="rounded-[var(--k-radius-card)]" />
          </div>
        </section>
      )}

      <section className={`${WRAP} k-public-section`} aria-labelledby="home-faq">
        <h2 id="home-faq" className="k-public-heading mb-6">{t("site.home.faqTitle")}</h2>
        <div className="k-public-faq">
          {faq.map(({ q, a }) => (
            <details key={q} className="group">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 py-4 min-h-[56px] text-lg font-semibold">
                {q}<span aria-hidden="true" className="shrink-0 group-open:rotate-45"><IconPlus size={24} /></span>
              </summary>
              <p className="k-public-lead pb-5">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
