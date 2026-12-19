import React, { useLayoutEffect, useRef } from "react";
import { useSceneCtx } from "../../motion/gsap/index.js";
import { calm } from "../../motion/env.js";
import { useI18n } from "../../i18n/I18nProvider";
import { tierRing, placeRing } from "./scene.js";
import { COLORS, choice } from "../../lib/theme";
import { onChoiceKeys } from "../kx/choiceKeys";
import { STRENGTH_TIERS, tierFor } from "../../lib/calc";

// The strength presets as one segmented row (Bench SaaS, prototype's layout):
// the handbook's four named strengths, each holding every % above the one
// before it up to and including its own (owner, option A; no five-tier
// ladder). The tier the current % falls in is lit; a tap sets its strength.
// The −/+ stepper under it fine-tunes.
export default function StrengthTiers({ pct, onPick, label, t }) {
  const { locale } = useI18n();
  const current = tierFor(pct);
  const root = useRef(null);
  const ring = useRef(null);
  const placed = useRef(false);
  const scene = useSceneCtx(root);
  const at = STRENGTH_TIERS.indexOf(current);
  // Use Flip in the room scene and the same four grid positions without it.
  useLayoutEffect(() => {
    const target = root.current?.querySelectorAll("button")[at];
    if (!scene || !ring.current || !target) return undefined;
    const indicator = ring.current;
    placeRing(scene, indicator, target, { first: !placed.current, ok: !calm() });
    placed.current = true;
    const refit = () => {
      scene.gsap.killTweensOf(indicator);
      scene.gsap.set(indicator, { clearProps: "transform" });
      tierRing(scene, indicator, target, true);
    };
    window.addEventListener("mo-env", refit);
    window.addEventListener("resize", refit);
    return () => {
      window.removeEventListener("mo-env", refit);
      window.removeEventListener("resize", refit);
      scene.gsap.killTweensOf(indicator);
    };
  }, [scene, at, locale]);
  return (
    <div ref={root} role="group" aria-label={label} onKeyDown={onChoiceKeys} className="k-tier-picker grid grid-cols-4 relative">
      {/* A retiring Flip context can revert inline transforms after React commits. */}
      <span key={scene ? "flip" : "grid"} ref={ring} aria-hidden="true" className="k-tier-indicator" data-grid={scene ? undefined : ""}
        style={scene ? undefined : { "--tier": at }} />
      {STRENGTH_TIERS.map((tier, i) => {
        const on = tier === current;
        const range = t(i === 0 ? "calc.tiers.rangeFirst" : "calc.tiers.range", { min: tier.min, max: tier.max });
        return (
          <button key={tier.name} type="button" aria-pressed={on} onClick={() => onPick(tier.pct)}
            aria-label={t("calc.tiers.pick", { name: tier.name, range })}
            className="kx-strength-chip min-h-[60px] border px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 text-center"
            style={{ ...choice(on), borderColor: on ? COLORS.actionText : COLORS.field }}>
            <span className="text-caption sm:text-sm leading-tight" style={{ fontWeight: on ? 600 : 500 }}>{tier.name}</span>
            <span dir="ltr" className="font-mono text-xs tabular-nums">{range}</span>
          </button>
        );
      })}
    </div>
  );
}
