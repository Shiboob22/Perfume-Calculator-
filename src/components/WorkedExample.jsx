import React from "react";
import { COLORS, SHAPE } from "../lib/theme";
import { useI18n } from "../i18n/I18nProvider";
import { IconBalance } from "./icons";
import { benchFigures } from "../site/benchFigures";
import { fmt2 } from "../lib/calc";

// Vol. III Formulation, §02 worked example: 100 ml at 25%. Shared by the
// landing hero and the sign-in screen so the two stay in sync.
export const WORKED_EXAMPLE = { oil: "23.75", alcohol: "60.75", total: "84.50" };

export function BottleLabel({ bottle }) {
  return <bdi dir="ltr" className="font-mono">{bottle.size} mL · {bottle.pct}%</bdi>;
}

export default function WorkedExample({ className = "", badge = null, bottle, ...rest }) {
  const { t } = useI18n();
  const weights = bottle ? benchFigures(bottle.size, bottle.pct) : WORKED_EXAMPLE;
  return (
    <figure {...rest} className={`p-6 ${SHAPE.panel} ${className}`} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}` }}>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 mb-4 text-sm font-medium" style={{ color: COLORS.ink }}>
        <span className="inline-flex items-center gap-2"><IconBalance size={24} />{bottle ? <BottleLabel bottle={bottle} /> : t("site.home.exampleLabel")}</span>
        {badge}
      </figcaption>
      {[["exampleOil", weights.oil], ["exampleAlcohol", weights.alcohol], ["exampleTotal", weights.total]].map(([key, grams], i) => (
        <div key={key} className="flex justify-between items-baseline py-3"
          style={{ borderTop: i === 2 ? `1px solid ${COLORS.inkSoft}` : "none", borderBottom: i < 1 ? `1px solid ${COLORS.line}` : "none" }}>
          <span style={{ color: COLORS.ink }}>{t(`site.home.${key}`)}</span>
          <span dir="ltr" className="font-mono text-2xl" style={{ color: i === 2 ? COLORS.forestDeep : COLORS.ink }}>{bottle ? fmt2(grams) : grams} g</span>
        </div>
      ))}
      <p className="mt-4 text-xs leading-relaxed" style={{ color: COLORS.inkSoft }}>{t(bottle ? "auth.gate.homeDensity" : "site.home.exampleNote")}</p>
    </figure>
  );
}
