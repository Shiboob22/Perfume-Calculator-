// Development only (Root.jsx: /lab/motion is not in a production build).
// Three throwaway prototypes for docs/redesign/MOTION-BRAINSTORM.md:
//   1. Origin: smoke rises from kyphi (landing, scroll-scrubbed)
//   2. Ninety days: the rest made visible (landing, pinned, scroll-scrubbed)
//   3. Ratio fills: the Bench's oil/alcohol bar (in-app, triggered)
// Strings are inline on purpose (a lab page, not shipped); the Arabic is a draft.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { benchFigures, BENCH_SIZES, BENCH_STRENGTHS } from "../site/benchFigures";
import { weightRatio } from "../lib/calc";
import { MILESTONES } from "../lib/calc/restTracker";
import { scrollFallback } from "../site/compounding/fallback";
import "./lab.css";

const COPY = {
  en: {
    title: "Motion lab", reduce: "Reduced motion", rtl: "Arabic (right to left)",
    originLabel: "1 · Landing · Origin", a: "Kyphi.", aSub: "The incense of ancient Egypt.",
    b: "Its recipe was cut into stone.", bSub: "Kyphira weighs yours, one drop at a time.",
    daysLabel: "2 · Landing · Ninety days", daysTitle: "Then you wait.",
    daysLead: "Scroll is the rest. Ninety days, five notes.",
    stops: ["Day 0", "Week 1", "Week 2", "Month 1", "Day 90"],
    notes: ["Logged. The bottle starts its rest.", "First note due. Smell it, write a line.", "Second note.", "Month one. Compare with week one.", "Ready. Your notes show where it peaked."],
    ratioLabel: "3 · In-app · Bench ratio fills", size: "Bottle, mL", strength: "Strength", custom: "Or type a size, mL",
    oil: "Oil", alcohol: "Alcohol", total: "Total", byWeight: "by weight",
    answered: (ms) => `Last change painted ${ms} ms after the input.`,
  },
  ar: {
    title: "مختبر الحركة", reduce: "تقليل الحركة", rtl: "العربية (من اليمين لليسار)",
    originLabel: "١ · الصفحة الرئيسية · الأصل", a: "الكيفي.", aSub: "بخور مصر القديمة.",
    b: "نُقشت وصفته على الحجر.", bSub: "كيفيرا تزن وصفتك، قطرة قطرة.",
    daysLabel: "٢ · الصفحة الرئيسية · تسعون يومًا", daysTitle: "ثم تنتظر.",
    daysLead: "التمرير هو الراحة. تسعون يومًا، خمس ملاحظات.",
    stops: ["اليوم 0", "الأسبوع 1", "الأسبوع 2", "الشهر 1", "اليوم 90"],
    notes: ["سُجّلت. تبدأ الزجاجة راحتها.", "حان وقت الملاحظة الأولى. شمّها واكتب سطرًا.", "الملاحظة الثانية.", "الشهر الأول. قارن بالأسبوع الأول.", "جاهزة. ملاحظاتك تُظهر متى بلغت ذروتها."],
    ratioLabel: "٣ · داخل التطبيق · نسبة طاولة الخلط", size: "الزجاجة، مل", strength: "التركيز", custom: "أو اكتب حجمًا، مل",
    oil: "الزيت", alcohol: "الكحول", total: "المجموع", byWeight: "بالوزن",
    answered: (ms) => `رُسم آخر تغيير بعد ${ms} مللي ثانية من الإدخال.`,
  },
};

const g2 = (n) => (Number.isFinite(n) ? n.toFixed(2) : "0.00");

// Scroll scenes only: where the browser has no scroll timelines, fallback.js writes --pp on each [data-pin].
function useScrollFallback(ref, off) {
  useEffect(() => {
    if (off || !ref.current || CSS.supports("animation-timeline: view()")) return undefined;
    return scrollFallback(ref.current);
  }, [ref, off]);
}

function Origin({ c, reduce }) {
  return (
    <section className="og" data-pin="" aria-labelledby="og-h">
      <div className="og-stage">
        {reduce
          ? <img className="og-film" src="/media/incense-poster.avif" alt="" />
          : <video className="og-film" src="/media/incense.mp4" poster="/media/incense-poster.avif" muted loop playsInline autoPlay preload="metadata" aria-hidden="true" tabIndex={-1} />}
        <div className="og-veil" aria-hidden="true" />
        <div className="og-copy">
          <p className="lab-label" style={{ position: "absolute", insetBlockStart: "-3rem", insetInline: 0 }}>{c.originLabel}</p>
          <div className="og-a"><h2 id="og-h" className="og-line">{c.a}</h2><p className="og-sub">{c.aSub}</p></div>
          <div className="og-b"><p className="og-line">{c.b}</p><p className="og-sub">{c.bSub}</p></div>
        </div>
        <div className="og-meter" aria-hidden="true"><i /></div>
      </div>
    </section>
  );
}

// Where each milestone sits on the scrubbed stretch: the fill runs from 5 % to 95 % of the pin.
const at = (d) => 0.05 + 0.9 * (d / 90);

function NinetyDays({ c }) {
  const days = MILESTONES.map((m) => m.days);
  return (
    <section className="nd" data-pin="" aria-labelledby="nd-h">
      <div className="nd-stage">
        <div className="nd-grid">
          <div className="nd-figure" aria-hidden="true">
            <div className="nd-glow" />
            <svg className="nd-bottle" viewBox="0 0 120 180">
              <rect x="48" y="6" width="24" height="18" fill="var(--c-ink)" />
              <rect x="42" y="24" width="36" height="10" fill="none" stroke="var(--c-ink)" strokeWidth="1.5" />
              <clipPath id="nd-glass"><rect x="14" y="40" width="92" height="132" rx="2" /></clipPath>
              <g clipPath="url(#nd-glass)">
                <rect className="nd-fresh" x="14" y="62" width="92" height="110" />
                <rect className="nd-rested" x="14" y="62" width="92" height="110" />
                <g className="nd-haze" fill="#fff">
                  {[[34, 90, 10], [70, 110, 14], [52, 140, 9], [86, 78, 7], [28, 150, 8]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} opacity=".35" filter="url(#nd-blur)" />)}
                </g>
              </g>
              <filter id="nd-blur"><feGaussianBlur stdDeviation="5" /></filter>
              <rect x="14" y="40" width="92" height="132" rx="2" fill="none" stroke="var(--c-ink)" strokeWidth="1.5" />
            </svg>
          </div>
          <div>
            <p className="lab-label">{c.daysLabel}</p>
            <h2 id="nd-h" className="nd-title">{c.daysTitle}</h2>
            <p style={{ color: "var(--c-ink-soft)" }}>{c.daysLead}</p>
            <div className="nd-track">
              <div className="nd-rail" aria-hidden="true">
                <div className="nd-fill" />
                {days.map((d) => <span key={d} className="nd-tick" style={{ "--at": d / 90 }} />)}
              </div>
              <ol className="nd-stops"><li>{c.stops[0]}</li><li>{c.stops[c.stops.length - 1]}</li></ol>
            </div>
            <div className="nd-notes">
              {c.notes.map((n, i) => (
                <p key={n} className="nd-note" style={{ "--s": i === 0 ? 0 : at(days[i]), "--e": i === days.length - 1 ? 1 : at(days[i + 1]) }}>
                  <b>{c.stops[i]}.</b> {n}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function RatioFills({ c }) {
  const [size, setSize] = useState(100);
  const [pct, setPct] = useState(25);
  const [typed, setTyped] = useState("");
  const [answered, setAnswered] = useState(null);
  const t0 = useRef(0);
  const ml = typed !== "" ? Math.max(0, Number(typed) || 0) : size;
  const f = benchFigures(ml, pct);
  const share = f.total > 0 ? f.oil / f.total : 0;
  const r = weightRatio(f.oil, f.alcohol);
  const mark = () => { t0.current = performance.now(); };
  // Measures input to the next painted frame: proof that the figures never wait on the bar.
  useLayoutEffect(() => {
    if (!t0.current) return;
    const start = t0.current;
    t0.current = 0;
    requestAnimationFrame(() => setAnswered(Math.round(performance.now() - start)));
  }, [ml, pct]);

  return (
    <section className="rf" aria-labelledby="rf-h">
      <p className="lab-label" style={{ maxWidth: "34rem", marginInline: "auto", marginBottom: "1rem" }} id="rf-h">{c.ratioLabel}</p>
      <div className="rf-card">
        <p className="lab-label" style={{ marginBottom: ".5rem" }}>{c.size}</p>
        <div className="rf-row" role="group" aria-label={c.size}>
          {BENCH_SIZES.map((s) => <button key={s} type="button" aria-pressed={typed === "" && s === size} onClick={() => { mark(); setTyped(""); setSize(s); }}>{s}</button>)}
        </div>
        <p className="lab-label" style={{ margin: "1rem 0 .5rem" }}>{c.strength}</p>
        <div className="rf-row" role="group" aria-label={c.strength}>
          {BENCH_STRENGTHS.map((s) => <button key={s.pct} type="button" aria-pressed={s.pct === pct} onClick={() => { mark(); setPct(s.pct); }}>{s.pct}%</button>)}
        </div>
        <label className="rf-field">{c.custom}
          <input inputMode="decimal" value={typed} placeholder={String(size)} onChange={(e) => { mark(); setTyped(e.target.value.replace(/[^0-9.]/g, "")); }} />
        </label>
        <dl className="rf-figs" aria-live="polite">
          <div><dt>{c.oil}</dt><dd dir="ltr">{g2(f.oil)} g</dd></div>
          <div><dt>{c.alcohol}</dt><dd dir="ltr">{g2(f.alcohol)} g</dd></div>
          <div><dt>{c.total}</dt><dd dir="ltr">{g2(f.total)} g</dd></div>
        </dl>
        <div className="rf-bar" style={{ "--share": share }} aria-hidden="true"><div className="rf-oil" /><div className="rf-edge" /></div>
        <p className="rf-meta"><span dir="ltr" key={r === null ? "-" : r.toFixed(2)} className="rf-settle">{r === null ? "—" : `1 : ${g2(r)}`}</span><span>{c.byWeight}</span></p>
        <p className="rf-live">{answered === null ? " " : c.answered(answered)}</p>
      </div>
    </section>
  );
}

export default function MotionLab() {
  const [reduce, setReduce] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [rtl, setRtl] = useState(false);
  const root = useRef(null);
  const c = COPY[rtl ? "ar" : "en"];
  useScrollFallback(root, reduce);
  useEffect(() => { document.title = "Motion lab · Kyphira"; }, []);
  return (
    <div ref={root} className="lab kx-dark" dir={rtl ? "rtl" : "ltr"} lang={rtl ? "ar" : "en"} data-reduce={reduce ? "" : undefined}>
      <header style={{ position: "sticky", top: 0, zIndex: 10, display: "flex", flexWrap: "wrap", gap: "1rem 1.5rem", alignItems: "center", padding: ".75rem 1rem", background: "color-mix(in srgb, var(--c-paper) 88%, transparent)", borderBottom: "1px solid var(--c-line)", fontSize: 14 }}>
        <strong>{c.title}</strong>
        <label style={{ display: "flex", gap: ".5rem", alignItems: "center", minHeight: 44 }}><input type="checkbox" checked={reduce} onChange={(e) => setReduce(e.target.checked)} /> {c.reduce}</label>
        <label style={{ display: "flex", gap: ".5rem", alignItems: "center", minHeight: 44 }}><input type="checkbox" checked={rtl} onChange={(e) => setRtl(e.target.checked)} /> {c.rtl}</label>
      </header>
      <main>
        <Origin c={c} reduce={reduce} />
        <NinetyDays c={c} />
        <RatioFills c={c} />
      </main>
    </div>
  );
}
