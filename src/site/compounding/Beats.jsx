import React from "react";
import { TYPE, COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import { MILESTONES } from "../../lib/calc/restTracker";
import { Film, useImagery } from "../Imagery";
import SmokeField from "../../components/kx/SmokeField";
import Ambient, { useAmbient } from "../Ambient";
import "./beats.css";

// Two beats of the home scroll scene; their motion is all in beats.css.
const BODY = "max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14 ps-14 sm:ps-16 lg:ps-20 relative w-full";

/**
 * Origin: smoke rises from kyphi. "Kyphi." is eaten by the rising smoke and the
 * name's story rises out of it. At rest (reduced motion, Calm, Off) both are
 * plain blocks over the still film. The kyphi band's text and its Listen button
 * live here while the scene is on (Home.jsx drops the band).
 */
export function Origin() {
  const { t } = useI18n();
  const imagery = useImagery();
  const ambient = useAmbient();
  return (
    <section data-stage="origin" data-pin aria-labelledby="og-h" className={`og ${imagery ? "kx-dark" : ""}`}>
      <div className="og-stage">
        {imagery ? <Film name="incense" className="og-film !absolute inset-0" /> : <SmokeField className="og-film absolute inset-0 w-full h-full" />}
        <div aria-hidden="true" className="og-veil" />
        <div className={BODY}>
          <div className="og-copy">
            <div className="og-a">
              <p className={`${TYPE.label} mb-4`} style={{ color: COLORS.dim }}>{t("site.home.kyphi.label")}</p>
              <p className="og-big ar-display font-serif">{t("site.compounding.origin.a")}</p>
              <p className="mt-4 font-serif italic text-[clamp(1.1rem,2.6vw,1.5rem)]" style={{ color: COLORS.inkSoft }}>{t("site.compounding.origin.aSub")}</p>
            </div>
            <div className="og-b">
              <h2 id="og-h" className={TYPE.title}>{t("site.home.kyphi.title")}</h2>
              <p className="mt-4 font-serif text-lg leading-relaxed measure" style={{ color: COLORS.inkSoft }}>{t("site.home.kyphi.text")}</p>
              {ambient && <Ambient />}
            </div>
          </div>
          <div aria-hidden="true" className="og-meter"><i /></div>
        </div>
      </div>
    </section>
  );
}

// Where a milestone sits on the scrubbed stretch: the rail fills from 5 % to 95 % of the pin.
const at = (d) => 0.05 + 0.9 * (d / 90);
const DAYS = MILESTONES.map((m) => m.days);

/**
 * Ninety days: the rest made visible. Scroll is time, at a constant rate, so
 * the first three notes crowd the start of the rail and the long middle is
 * waiting. The milestones are the Journal's own; the colour deepening and the
 * haze clearing are a picture of time passing, not a claim about chemistry.
 */
export function NinetyDays() {
  const { t } = useI18n();
  const name = (k) => t(`journal.page.milestones.${k}`);
  return (
    <section data-stage="days" data-pin aria-labelledby="nd-h" className="nd">
      <div className="nd-stage">
        <div className={BODY}>
          <div className="nd-grid">
            <div className="nd-figure" aria-hidden="true">
              <div className="nd-glow" />
              <svg className="nd-bottle" viewBox="0 0 120 180">
                <rect x="48" y="6" width="24" height="18" fill="var(--c-ink)" />
                <rect x="42" y="24" width="36" height="10" fill="none" stroke="var(--c-ink)" strokeWidth="1.5" />
                <clipPath id="nd-glass"><rect x="14" y="40" width="92" height="132" rx="2" /></clipPath>
                <filter id="nd-blur"><feGaussianBlur stdDeviation="5" /></filter>
                <g clipPath="url(#nd-glass)">
                  <rect className="nd-fresh" x="14" y="62" width="92" height="110" />
                  <rect className="nd-rested" x="14" y="62" width="92" height="110" />
                  <g className="nd-haze" fill="#fff" filter="url(#nd-blur)">
                    {[[34, 90, 10], [70, 110, 14], [52, 140, 9], [86, 78, 7], [28, 150, 8]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} opacity=".35" />)}
                  </g>
                </g>
                <rect x="14" y="40" width="92" height="132" rx="2" fill="none" stroke="var(--c-ink)" strokeWidth="1.5" />
              </svg>
            </div>
            <div>
              <p className={`${TYPE.label} mb-4`} style={{ color: COLORS.dim }}>{t("site.compounding.days.step")}</p>
              <h2 id="nd-h" className={TYPE.title}>{t("site.compounding.days.title")}</h2>
              <p className="mt-4 font-serif text-lg measure" style={{ color: COLORS.inkSoft }}>{t("site.compounding.days.lead")}</p>
              <div aria-hidden="true" className="nd-rail">
                <div className="nd-fill" />
                {DAYS.map((d) => <span key={d} className="nd-tick" style={{ "--at": d / 90 }} />)}
              </div>
              <p aria-hidden="true" className="nd-ends text-sm" style={{ color: COLORS.dim }}><span>{name(MILESTONES[0].k)}</span><span>{name(MILESTONES[MILESTONES.length - 1].k)}</span></p>
              <ol className="nd-notes font-serif text-lg" style={{ color: COLORS.inkSoft }}>
                {MILESTONES.map((m, i) => (
                  <li key={m.k} className="nd-note" style={{ "--s": i === 0 ? 0 : at(DAYS[i]), "--e": i === DAYS.length - 1 ? 1 : at(DAYS[i + 1]) }}>
                    <b className="font-sans">{name(m.k)}.</b> {t(`site.compounding.days.notes.${m.k}`)}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
