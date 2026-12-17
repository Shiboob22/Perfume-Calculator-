import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/I18nProvider";
import { MILESTONES } from "../../lib/calc/restTracker";
import { buildCurve } from "../../lib/calc/curve";
import { calm } from "../../motion/env";

const WRAP = "max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-14";
// Example ratings, one per milestone, labelled as an example on the page (never a claim about maceration).
const EXAMPLE = [2, 2, 3, 4, 5];
const LAST = MILESTONES.length - 1;
const BOX = { width: 400, height: 120 };

/**
 * "Then you wait." (Brief v2, section 5): batch No. 001 through the Journal's
 * five milestones. The list holds every mark's text. On wide screens with full
 * motion the card beside it is sticky and follows the mark in the middle of the
 * screen (native scroll, nothing pinned); otherwise the card rests at Month 3.
 */
export default function DaysBand() {
  const { t, locale } = useI18n();
  const [at, setAt] = useState(LAST);
  const list = useRef(null);

  // After hydration only (the prerender shows the resting state), so the HTML never differs.
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const items = [...list.current.querySelectorAll("[data-mark]")];
    let observer;
    const sync = () => {
      observer?.disconnect();
      observer = null;
      if (!wide.matches || calm()) {
        setAt(LAST);
        return;
      }
      // Start at the nearest mark even after a mid-page resize or history restore.
      const middle = window.innerHeight / 2;
      const distances = items.map(el => {
        const { top, height } = el.getBoundingClientRect();
        return Math.abs(top + height / 2 - middle);
      });
      setAt(distances.indexOf(Math.min(...distances)));
      observer = new IntersectionObserver((entries, source) => {
        if (source !== observer) return;
        for (const e of entries) if (e.isIntersecting) setAt(Number(e.target.dataset.mark));
      }, { rootMargin: "-45% 0px -45% 0px" });
      items.forEach(el => observer.observe(el));
    };
    sync();
    wide.addEventListener("change", sync);
    window.addEventListener("mo-env", sync);
    return () => {
      observer?.disconnect();
      wide.removeEventListener("change", sync);
      window.removeEventListener("mo-env", sync);
    };
  }, []);

  const ready = at === LAST;
  const notes = MILESTONES.slice(0, at + 1).map((m, i) => ({ id: m.k, day: m.days, rating: EXAMPLE[i] }));
  const curve = buildCurve(notes, { ...BOX, rtl: locale === "ar" });
  const peak = ready && curve.points.find((p) => p.id === curve.peak?.id);
  const name = (k) => t(`journal.page.milestones.${k}`);

  return (
    <section data-days className="k2-days" aria-labelledby="k2-days">
      <div className={`${WRAP} k2-days-grid`}>
        <div className="min-w-0">
          <p className="k2-kicker">{t("site.compounding.days.step")}</p>
          <h2 id="k2-days" className="k2-display">{t("site.compounding.days.title")}</h2>
          <p className="k-public-lead mt-4">{t("site.compounding.days.lead")}</p>
          <ol ref={list} className="k2-marks">
            {MILESTONES.map((m, i) => (
              <li key={m.k} data-mark={i} data-on={i <= at ? "" : undefined}>
                <strong>{name(m.k)}</strong>
                <span>{t(`site.compounding.days.notes.${m.k}`)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="k2-days-side min-w-0">
          <div data-days-card className="k2-batch" aria-hidden="true">
            <div className="flex items-center justify-between gap-3 font-semibold">
              <span>{t("site.home.v2.days.batch")}</span>
              <span data-state={ready ? "ready" : "resting"} className="k2-state">{t(`site.home.v2.days.${ready ? "ready" : "resting"}`)}</span>
            </div>
            <div className="k2-track">
              <span className="k2-fill" data-ready={ready ? "" : undefined} style={{ transform: `scaleX(${Math.max(MILESTONES[at].days / 90, 0.03)})` }} />
              {MILESTONES.map((m, i) => (
                <i key={m.k} data-on={i <= at ? "" : undefined} style={{ insetInlineStart: `${(m.days / 90) * 100}%` }} />
              ))}
            </div>
            <div className="flex justify-between text-sm mt-3"><span>{name("d1")}</span><span>{name("m3")}</span></div>
            <p className="k2-batch-note">{name(MILESTONES[at].k)}. {t(`site.compounding.days.notes.${MILESTONES[at].k}`)}</p>
            <svg viewBox={`0 0 ${BOX.width} ${BOX.height}`} className="k2-curve">
              <line x1="14" x2={BOX.width - 14} y1={BOX.height - 22} y2={BOX.height - 22} />
              {curve.path && <path d={curve.path} />}
              {curve.points.map((p) => <circle key={p.id} cx={p.x} cy={p.y} r="4" />)}
              {peak && <circle data-peak cx={peak.x} cy={peak.y} r="10" className="k2-peak" />}
            </svg>
            <p className="text-sm mt-1 opacity-80">{t("site.home.v2.days.caption")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
