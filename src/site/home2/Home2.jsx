import React, { useEffect, useRef, useState } from "react";
import { calm, Link } from "../../motion";
import { useI18n } from "../../i18n/I18nProvider";
import { localePath } from "../meta";
import { Photo } from "../Imagery";
import LiveBench from "../LiveBench";
import DaysBand from "./DaysBand";
import PlanCards from "../PlanCards";
import Ambient, { useAmbient } from "../Ambient";
import RoomsGrid, { TrustStrip, FreeToStart } from "../RoomsGrid";
import { GuideRows } from "../GuideRows";
import { benchFigures, BENCH_DEFAULT } from "../benchFigures";
import { fmt2 } from "../../lib/calc";
import { IconArrow, IconBook, IconPlus } from "../../components/icons";
import { useBuildFlag } from "../compounding/useCompounding";
import { motionOn, lowPower } from "../../motion/env";
import { pageLevel } from "../../motion/level";
import "./homemotion.css";

const WRAP = "max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14";

// Photo-led home (Brief v2, flag `home2`): hero, trust strip, Weigh and Pour,
// the ninety days, the rooms strip, the Library, sellers, plans, the kyphi
// band (chant on Listen only), questions and the photo close.
export default function Home2() {
  const { t, locale } = useI18n();
  const to = (path) => localePath(locale, path);
  // Until the first edit, a general Bench visit should still open the user's draft.
  const [selection, setSelection] = useState(null);
  const fig = selection?.fig ?? benchFigures(BENCH_DEFAULT.size, BENCH_DEFAULT.pct);
  const faq = t.raw("site.home.faq");
  const ambient = useAmbient();
  // Scroll motion (flag homemotion): all in homemotion.css, which also needs the motion layer and full motion.
  const motion = useBuildFlag("homemotion");
  // The rooms strip's buttons: about one screen of tiles, mirrored in Arabic (scrollLeft runs negative in RTL).
  const slide = (dir) => {
    const ul = document.querySelector("#rooms ul");
    if (!ul) return;
    const rtl = getComputedStyle(ul).direction === "rtl" ? -1 : 1;
    ul.scrollBy({ left: dir * rtl * ul.clientWidth * 0.8, behavior: calm() ? "instant" : "smooth" });
  };
  const cta = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <a href={selection?.href ?? to("/bench?ref=home")} className="kx-primary inline-flex items-center gap-2 px-6 min-h-[48px] font-semibold">
        {t("site.home.ctaApp")} <IconArrow size={18} />
      </a>
      <FreeToStart />
    </div>
  );

  return (
    <div data-home2 data-homemotion={motion ? "" : undefined}>
      <section className="k2-photo k2-hero kx-dark" aria-labelledby="home-h1">
        <Photo name="kitchen-pour" priority sizes="100vw" ratio="auto" className="k2-bg" />
        {motion && <HeroLayers />}
        <div className={`${WRAP} k2-hero-grid`}>
          <div className="min-w-0">
            <h1 id="home-h1" className="k2-display">{t("site.home.v2.h1")}</h1>
            <p className="k-public-lead mt-5">{t("site.home.lead")}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
              {cta}
              <Link to={to("/library")} className="k-public-link inline-flex items-center gap-2 min-h-[44px]">
                <IconBook size={18} /> {t("site.home.ctaGuides")}
              </Link>
            </div>
          </div>
          <div className="k2-card min-w-0">
            <LiveBench onTotal={(_, fig, href) => setSelection({ fig, href })} />
          </div>
        </div>
      </section>

      <TrustStrip />

      <Chapter id="weigh" photo="kitchen-step-weigh" target={fig.oil} />
      <Chapter id="pour" photo="kitchen-step-alcohol" target={fig.alcohol} level={motion} />
      <DaysBand />

      <section className={`${WRAP} k-public-section`} aria-labelledby="home-rooms">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div className="min-w-0">
            <h2 id="home-rooms" className="k-public-heading">{t("site.compounding.rooms.title")}</h2>
            <p className="k-public-lead mt-2">{t("site.compounding.rooms.text")}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="k2-arrow" aria-label={t("site.home.v2.rooms.prev")} onClick={() => slide(-1)}><IconArrow size={20} className="k2-back" /></button>
            <button type="button" className="k2-arrow" aria-label={t("site.home.v2.rooms.next")} onClick={() => slide(1)}><IconArrow size={20} /></button>
          </div>
        </div>
        <RoomsGrid labelledBy="home-rooms" strip />
      </section>

      <section data-library className={`${WRAP} k-public-section`} aria-labelledby="home-library">
        <h2 id="home-library" className="k-public-heading">{t("site.home.guidesTitle")}</h2>
        <p className="k-public-lead mt-2 mb-6">{t("site.home.guidesLead")}</p>
        <GuideRows />
        <Link to={to("/library")} className="k-public-link inline-flex items-center gap-2 mt-4 min-h-[44px]">
          {t("site.home.allGuides")} <IconArrow size={18} />
        </Link>
      </section>

      <section data-sell className="k2-photo k2-chapter kx-dark" aria-labelledby="k2-sell">
        <Photo name="kitchen-print" sizes="100vw" ratio="auto" className="k2-bg" />
        <div className={`${WRAP} k2-chapter-grid`}>
          <div className="min-w-0">
            <p className="k2-kicker">{t("site.home.v2.sell.step")}</p>
            <h2 id="k2-sell" className="k2-display">{t("site.home.v2.sell.title")}</h2>
            <p className="k-public-lead mt-4">{t("site.home.v2.sell.text")}</p>
          </div>
          <div className="min-w-0">
            <ul className="k2-points">
              {t.raw("site.home.v2.sell.points").map((line) => <li key={line}>{line}</li>)}
            </ul>
            <Link to={to("/pricing")} className="k-public-link inline-flex items-center gap-2 mt-4 min-h-[44px]">
              {t("site.home.v2.sell.link")} <IconArrow size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section data-plans className={`${WRAP} k-public-section`} aria-labelledby="k2-plans">
        <h2 id="k2-plans" className="k-public-heading">{t("site.pricing.title")} {t("site.pricing.titleEm")}</h2>
        <p className="k-public-lead mt-2 mb-6">{t("site.pricing.lead")}</p>
        <PlanCards table={false} />
      </section>

      <section data-kyphi className="k2-photo k2-chapter kx-dark" aria-labelledby="k2-kyphi">
        <Photo name="kitchen-about" sizes="100vw" ratio="auto" className="k2-bg" />
        <div className={`${WRAP} k2-chapter-grid`}>
          <div className="min-w-0">
            <p className="k2-kicker">{t("site.home.kyphi.label")}</p>
            <h2 id="k2-kyphi" className="k-public-heading">{t("site.home.kyphi.title")}</h2>
            <p className="k-public-lead mt-2">{t("site.home.kyphi.text")}</p>
            <Link to={to("/about")} className="k-public-link inline-flex items-center gap-2 mt-4 min-h-[44px]">
              {t("site.aboutNav")} <IconArrow size={18} />
            </Link>
          </div>
          <div className="min-w-0">{ambient && <Ambient autoplay={false} />}</div>
        </div>
      </section>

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

      <section data-closing className="k2-photo k2-chapter kx-dark" aria-labelledby="home-closing">
        <Photo name="kitchen-window" sizes="100vw" ratio="auto" className="k2-bg" />
        <div className={`${WRAP} k2-chapter-grid`}>
          <div className="min-w-0">
            <h2 id="home-closing" className="k2-display">{t("site.home.closing.title")}</h2>
            <div className="mt-6">{cta}</div>
          </div>
        </div>
      </section>
    </div>
  );
}

/** One photo chapter: the old hero line as its title, the scale target from the hero card. */
function Chapter({ id, photo, target, level = false }) {
  const { t } = useI18n();
  const k = (key) => t(`site.home.v2.${id}.${key}`);
  return (
    <section data-chapter={id} className="k2-photo k2-chapter kx-dark" aria-labelledby={`k2-${id}`}>
      {/* The stage is display: contents unless the chapter is pinned (homemotion.css). */}
      <div className="k2-stage">
        <Photo name={photo} sizes="100vw" ratio="auto" className="k2-bg" />
        {level && <span className="k2-level" aria-hidden="true" />}
        <div className={`${WRAP} k2-chapter-grid`}>
          <div className="min-w-0">
            <p className="k2-kicker">{k("step")}</p>
            <h2 id={`k2-${id}`} className="k2-display">{k("title")}</h2>
            <p className="k-public-lead mt-4">{k("text")}</p>
          </div>
          <p className="min-w-0">
            <span className="k2-kicker block">{k("target")}</span>
            <span dir="ltr" data-target className="k2-target">{fmt2(target)}<span className="k2-unit"> {t("units.g")}</span></span>
          </p>
        </div>
      </div>
    </section>
  );
}

const layer = (n) => (
  <picture key={n} className={`k2-layer k2-layer-${n}`}>
    <source type="image/avif" srcSet={`/media/kitchen-pour-${n}-960.avif 960w, /media/kitchen-pour-${n}-1920.avif 1920w`} sizes="100vw" />
    <img src={`/media/kitchen-pour-${n}.webp`} alt="" width="1920" height="1080" loading="lazy" decoding="async" />
  </picture>
);

/**
 * The hero photo in five planes (the city through the glass, the room, the
 * towel and mug, the pouring hand, the flask; the owner's cut-outs and clean
 * plate, 2026-12-19), stacked over the plain photo, which stays the page's first
 * image. Everything on the counter moves as one ground; the hand and the flask
 * move as one, so the stream never leaves the neck. Added after the page has
 * loaded so they never compete with it; shown and moved only by homemotion.css
 * (wide screens, full motion). The pointer nudges the city on a mouse or trackpad.
 */
function HeroLayers() {
  const ref = useRef(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (document.readyState === "complete") { setLoaded(true); return undefined; }
    const on = () => setLoaded(true);
    addEventListener("load", on, { once: true });
    return () => removeEventListener("load", on);
  }, []);
  useEffect(() => {
    const hero = ref.current?.parentElement;
    if (!loaded || !hero || !matchMedia("(pointer: fine)").matches) return undefined;
    const move = (e) => {
      if (!motionOn() || pageLevel() !== "full" || lowPower() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--hx", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
      hero.style.setProperty("--hy", ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
    };
    hero.addEventListener("pointermove", move);
    return () => hero.removeEventListener("pointermove", move);
  }, [loaded]);
  return (
    <div ref={ref} className="k2-layers" aria-hidden="true">
      {loaded && (
        <>
          {layer("city")}
          <div className="k2-layer k2-ground">
            {layer("room")}
            {layer("props")}
            <div className="k2-layer k2-pour">{layer("hand")}{layer("flask")}</div>
          </div>
        </>
      )}
    </div>
  );
}
