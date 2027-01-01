import React from "react";
import { useI18n } from "../../i18n/I18nProvider";
import { pourProgress } from "../../lib/pourProgress.js";
import { POUR_BAND } from "../../lib/calc";

export function ReceiptReading({ value, print = false }) {
  return (
    <span className="k-receipt-reading" key={print ? value : undefined} data-print={print || undefined}
      style={print ? { "--k-digits": value.length } : undefined}>{value}</span>
  );
}

function Digits({ shown, size, print }) {
  return (
    <span className="block text-end leading-none tabular-nums" style={{ fontSize: size }}>
      <ReceiptReading value={shown} print={print} />
    </span>
  );
}

function ScaleHeader({ stable, unit, label }) {
  return (
    <div aria-hidden="true" className="flex items-center justify-between text-xs">
      <span data-stable={stable ? "true" : "false"} className="k-scale-stable inline-flex items-center gap-1.5">
        <span className="k-scale-dot font-mono">{stable ? "●" : "○"}</span>{stable && label}
      </span>
      <span data-lamp className="k-scale-unit px-1.5 font-mono" dir="ltr">{unit}</span>
    </div>
  );
}

// The Bench prints its calculated weights. Pour Along shows the current
// measurement immediately so the user can stop at the target weight.
export default function ScaleDisplay({ label, caption, grams, rows, target = null, tolerance = POUR_BAND, unit = "g", stable, labels, states, format, variant = "full", decorative = false, children }) {
  const { t } = useI18n();
  const fmt = format || ((n) => Number(n).toFixed(2));
  const clean = (g) => (Number(g) > 0 ? Number(g) : 0);

  if (variant === "bar") {
    return (
      <div data-scale="bar" aria-hidden={decorative || undefined} className="k-scale flex flex-1 min-w-0 justify-between gap-3 px-3 py-1.5">
        {(rows || []).map((r) => (
          <span key={r.key} className="min-w-0 flex flex-col">
            <span className="k-scale-caption text-micro uppercase tracking-[0.12em] rtl:tracking-normal">{r.label}</span>
            <span dir="ltr" className="text-start rtl:text-end whitespace-nowrap leading-tight tabular-nums font-mono text-xl"><ReceiptReading value={fmt(clean(r.grams))} print /><span className="text-sm ms-0.5">{unit}</span></span>
          </span>
        ))}
      </div>
    );
  }

  if (rows) {
    return (
      <div data-scale="rows" role={decorative ? undefined : "group"} aria-label={decorative ? undefined : label} aria-hidden={decorative || undefined}
        className="k-scale k-room-receipt px-3.5 py-3 flex flex-col gap-2">
        <ScaleHeader stable={stable ?? true} unit={unit} label={t("bench.pour.stable")} />
        {rows.map((r) => (
          <div key={r.key} data-row={r.key} className="k-scale-row pt-2">
            <span className="k-scale-caption block text-micro uppercase tracking-[0.12em] rtl:tracking-normal">{r.label}</span>
            <Digits shown={fmt(clean(r.grams))} size="clamp(30px, 9vw, 40px)" print />
          </div>
        ))}
      </div>
    );
  }

  const value = clean(grams);
  const shown = fmt(value);
  const p = target == null || !(Number(target) > 0) ? null : pourProgress(value, target, tolerance);
  const state = p?.state ?? null;
  const lit = stable ?? (p ? state === "ok" : value === 0);
  const spoken = p
    ? `${label}: ${shown} ${unit} of ${fmt(target)} ${unit}${labels?.[state] ? `, ${labels[state]}` : ""}`
    : `${label}: ${shown} ${unit}`;
  return (
    <div role="group" aria-label={label} data-scale="full" className="k-room-panel p-4 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <span className="text-xs uppercase tracking-[0.12em] rtl:tracking-normal">{caption || label}</span>
        {p && <span dir="ltr" className="text-caption font-mono tabular-nums">{fmt(target)} {unit}</span>}
      </div>
      <div className="k-scale k-room-receipt mt-3 px-3.5 py-3">
        <ScaleHeader stable={lit} unit={unit} label={t("bench.pour.stable")} />
        <p aria-live="polite" aria-label={spoken} className="k-scale-row mt-2 pt-3">
          <Digits shown={shown} size="clamp(44px, 14vw, 64px)" />
        </p>
        {p && (
          <div className="px-px mt-3">
            <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={Number(target)} aria-valuenow={Math.max(0, Math.min(value, Number(target)))}
              className="k-scale-track relative h-2 w-full" style={{ "--pour-band": `${tolerance * 100}%`, "--pour-fill": p.fraction }}>
              <div aria-hidden="true" className="h-full" data-state={state} />
              <span aria-hidden="true" className="k-pour-edge" />
            </div>
          </div>
        )}
      </div>
      {/* Always one line, so the controls below stay put when a state has no words. */}
      {p && states && <p className="mt-2.5 min-h-5 text-sm">{states[state]}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
