import React from "react";
import { TYPE, COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import { MILESTONES } from "../../lib/calc/restTracker";
import { ETHANOL_TINT, mixHex, oilShade } from "../../lib/calc/flacon";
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
 * waiting. The milestones are the Journal's own. The bottle shows time and
 * care, never chemistry: the light crosses it day after day, the cap lifts
 * for a smell at each mark, and the label gets a line.
 */
export function NinetyDays() {
  const { t } = useI18n();
  const name = (k) => t(`journal.page.milestones.${k}`);
  return (
    <section data-stage="days" data-pin aria-labelledby="nd-h" className="nd">
      <div className="nd-stage">
        <div className={BODY}>
          <div className="nd-grid">
            <RestingFlacon name={name} t={t} />
            <div>
              <p className={`${TYPE.label} mb-4`} style={{ color: COLORS.dim }}>{t("site.compounding.days.step")}</p>
              <h2 id="nd-h" className={TYPE.title}>{t("site.compounding.days.title")}</h2>
              <p className="mt-4 font-serif text-lg measure" style={{ color: COLORS.inkSoft }}>{t("site.compounding.days.lead")}</p>
              <div aria-hidden="true" className="nd-rail">
                <div className="nd-fill" />
                {DAYS.map((d) => <span key={d} className="nd-tick-mark" style={{ "--at": d / 90 }} />)}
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

// The glass, cap and highlights are the Bench's flacon (kx/Flacon), resting:
// one liquid (mixed), a paper label, its shadow and the light it throws.
const LIQUID = (() => {
  const oil = oilShade(25, "light");
  const eth = ETHANOL_TINT.light;
  return { top: mixHex(oil.top, eth.top, 0.35), deep: mixHex(oil.base, eth.deep, 0.15), caustic: oil.top };
})();
const CAVITY = "M24 50H96C98.5 50 100 51.5 100 54V139C100 141.5 98.5 143 96 143H24C21.5 143 20 141.5 20 139V54C20 51.5 21.5 50 24 50Z";
const GLASS = "M48 30H72V38C72 42 76 44 82 44H98C103 44 106 47 106 52V146C106 151 103 154 98 154H22C17 154 14 151 14 146V52C14 47 17 44 22 44H38C44 44 48 42 48 38Z";
const frac = (d) => d / 90; // as the rail ticks: the CSS places a mark at 5 % + 90 % of this

/**
 * A: the light crosses the glass and the shadow swings round the base, one
 * sweep per stretch of days, dark between them. C: at each milestone the cap
 * lifts aside and a wisp rises (a smell). D: then that milestone's line is
 * written on the label. All decoration (the notes list is the text); at rest
 * the light stands in the afternoon, the cap is closed and the label is full.
 */
function RestingFlacon({ name, t }) {
  const ink = "var(--c-ink)";
  return (
    <div className="nd-figure" aria-hidden="true">
      <svg className="nd-bottle" viewBox="-50 -40 220 204">
        <defs>
          <clipPath id="nd-cav"><path d={CAVITY} /></clipPath>
          <clipPath id="nd-glass-clip"><path d={GLASS} /></clipPath>
          <linearGradient id="nd-liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={LIQUID.top} /><stop offset="1" stopColor={LIQUID.deep} /></linearGradient>
          {/* thicker liquid at the walls reads darker */}
          <linearGradient id="nd-depth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".22" /><stop offset=".22" stopColor="#000" stopOpacity="0" /><stop offset=".78" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".26" /></linearGradient>
          <linearGradient id="nd-glassfill" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFF" stopOpacity=".32" /><stop offset=".18" stopColor="#FFF" stopOpacity=".06" /><stop offset=".8" stopColor="#FFF" stopOpacity=".02" /><stop offset="1" stopColor="#FFF" stopOpacity=".24" /></linearGradient>
          <linearGradient id="nd-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6F6A61" /><stop offset=".35" stopColor="#E7E2D8" /><stop offset=".55" stopColor="#B3AEA4" /><stop offset="1" stopColor="#5E5951" /></linearGradient>
          <linearGradient id="nd-paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F6F0E3" /><stop offset="1" stopColor="#EAE1CF" /></linearGradient>
          <linearGradient id="nd-glint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFF" stopOpacity="0" /><stop offset=".5" stopColor="#FFF" stopOpacity=".75" /><stop offset="1" stopColor="#FFF" stopOpacity="0" /></linearGradient>
          <filter id="nd-soft" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="3" /></filter>
          <filter id="nd-softer" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>

        {/* ground: contact shadow, then the cast shadow and the amber light the liquid throws into it */}
        <ellipse cx="60" cy="154" rx="48" ry="3.5" fill="#000" opacity=".28" filter="url(#nd-soft)" />
        <g className="nd-shadow">
          <ellipse cx="60" cy="155" rx="46" ry="6" fill="#000" opacity=".3" filter="url(#nd-softer)" />
          <ellipse className="nd-caustic" cx="60" cy="155" rx="22" ry="3" fill={LIQUID.caustic} filter="url(#nd-soft)" />
        </g>

        {/* the smell at each mark: wisps from the open neck, behind the cap */}
        {MILESTONES.map((m) => (
          <path key={m.k} className="nd-wisp" style={{ "--at": frac(m.days) }} pathLength="1"
            d="M60 30C55 22 65 16 60 7S55 -10 61 -18S66 -30 59 -36" fill="none" stroke={ink} strokeOpacity=".45" strokeWidth="1.1" strokeLinecap="round" />
        ))}

        {/* the liquid, mixed and still */}
        <g clipPath="url(#nd-cav)">
          <rect x="20" y="61" width="80" height="82" fill="url(#nd-liq)" />
          <rect x="20" y="61" width="80" height="82" fill="url(#nd-depth)" />
          <path d="M20 62.5Q22 60.6 24.5 60.8H95.5Q98 60.6 100 62.5" fill="none" stroke="#FFF" strokeOpacity=".7" strokeWidth=".8" />
          <rect x="20" y="61" width="80" height="2.5" fill="#FFF" opacity=".18" />
        </g>

        {/* glass: outer wall, inner wall, heavy base, fixed highlights, shoulder glint */}
        <path d={GLASS} fill="url(#nd-glassfill)" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
        <path d={CAVITY} fill="none" stroke={ink} strokeOpacity=".28" strokeWidth=".7" />
        <path d="M22 148.5H98" stroke="#FFF" strokeOpacity=".45" strokeWidth="1" />
        <rect x="23.5" y="56" width="3.5" height="78" rx="1.75" fill="#FFF" opacity=".5" />
        <rect x="29.5" y="58" width="1" height="60" rx=".5" fill="#FFF" opacity=".28" />
        <path d="M92 47.5C95 47.5 97.5 48.5 99 50.5" stroke="#FFF" strokeOpacity=".85" strokeWidth="1" strokeLinecap="round" fill="none" />

        {/* the paper label, glued on the front */}
        <rect x="26" y="66" width="68" height="72" rx="1" fill="#000" opacity=".12" transform="translate(.8 1.2)" />
        <rect x="26" y="66" width="68" height="72" rx="1" fill="url(#nd-paper)" stroke="#3A2A1A" strokeOpacity=".35" strokeWidth=".5" />
        <path d="M30 76H90" stroke="#3A2A1A" strokeOpacity=".5" strokeWidth=".5" />

        {/* the day's light crossing the glass */}
        <g clipPath="url(#nd-glass-clip)"><rect className="nd-glint" x="44" y="40" width="16" height="116" fill="url(#nd-glint)" /></g>

        {/* the cap: each milestone lifts it aside once (nested, so the lifts add up) */}
        {MILESTONES.reduce((cap, m) => <g className="nd-lift" style={{ "--at": frac(m.days) }}>{cap}</g>, (
          <g>
            <rect x="44" y="26" width="32" height="5" rx="1" fill="url(#nd-metal)" stroke={ink} strokeWidth=".8" />
            <rect x="40" y="4" width="40" height="23" rx="2" fill="url(#nd-metal)" stroke={ink} strokeWidth="1" />
            <path d="M44 6.5V24.5M47.5 6.5V24.5M51 6.5V24.5M54.5 6.5V24.5M58 6.5V24.5M61.5 6.5V24.5M65 6.5V24.5M68.5 6.5V24.5M72 6.5V24.5M75.5 6.5V24.5" stroke="#000" strokeOpacity=".14" strokeWidth=".6" />
            <rect x="41.5" y="5" width="37" height="2" rx="1" fill="#FFF" opacity=".35" />
          </g>
        ))}
      </svg>

      {/* the label's writing, in the page's language and direction */}
      <div className="nd-label font-serif italic">
        <p className="nd-label-no">{t("journal.page.no", { no: "001" })}</p>
        <ol>
          {MILESTONES.map((m, i) => (
            <li key={m.k} className="nd-line" style={{ "--at": frac(m.days) }}>
              {name(m.k)} <span className="nd-tick">✓</span>{i === MILESTONES.length - 1 && <> {t("site.compounding.days.ready")}</>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
