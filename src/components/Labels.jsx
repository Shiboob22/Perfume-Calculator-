import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { COLORS, choice } from "../lib/theme";
import { onChoiceKeys } from "./kx/choiceKeys";
import { useI18n } from "../i18n/I18nProvider";
import { errorText } from "../i18n/errorText";
import { useEntitlements } from "../lib/useEntitlements";
import { can } from "../lib/entitlements";
import { listBatches } from "../lib/fragranceApi";
import { LABEL_SIZES, LABEL_LIMITS, MAX_COPIES, customSize, labelFields, perSheet, typeSizes, compactLayout, estimateEm, qrMm } from "../lib/labels";
import { SITE_URL } from "../site/meta";
import ProLocked from "./ProLocked";
import RoomHeader from "./kx/RoomHeader";

const inputStyle = { background: COLORS.cardHi, color: COLORS.ink, border: `1px solid ${COLORS.field}` };

// /app/labels?batch=<id> (Pro): printable bottle labels for one logged
// batch. Sizes are in millimetres so the printout matches label stock;
// "Print" hands the sheet to the browser (or its Save as PDF).
export default function Labels() {
  const { t, dir } = useI18n();
  const entitlements = useEntitlements();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const id = params.get("batch");
  // From the order queue: one buyer's bottle (?for=<name>&ml=<size>).
  const order = Number(params.get("ml")) > 0 ? { sizeMl: Number(params.get("ml")), forName: params.get("for") ?? "" } : null;
  const [batch, setBatch] = useState(state?.batch?.id === id ? state.batch : null);
  const [error, setError] = useState(null);
  const [sizeKey, setSizeKey] = useState("medium");
  const [custom, setCustom] = useState({ w: "60", h: "35" });
  const [lot, setLot] = useState(null); // null: the batch's stored lot
  const [copies, setCopies] = useState(1);
  // An order's label carries a QR to its buyer page (?code=, 0040), drawn by a
  // library loaded only here.
  const code = /^[0-9a-f]{32}$/.test(params.get("code") ?? "") ? params.get("code") : null;
  const [qr, setQr] = useState(null);
  useEffect(() => {
    if (!code) return undefined;
    let live = true;
    import("../lib/qr").then(({ qrSvg, buyerUrl }) => { if (live) setQr(qrSvg(buyerUrl(SITE_URL, code))); }).catch(() => {});
    return () => { live = false; };
  }, [code]);

  // Real text widths for the roll label: canvas measurement in the page's
  // font, re-run once the fonts have loaded; the estimate if there is no canvas.
  const [fontsReady, setFontsReady] = useState(0);
  useEffect(() => { document.fonts?.ready?.then(() => setFontsReady((n) => n + 1)).catch(() => {}); }, []);
  const em = useMemo(() => {
    try {
      const ctx = document.createElement("canvas").getContext("2d");
      const family = getComputedStyle(document.body).fontFamily;
      ctx.font = `500 100px ${family}`;
      if (!ctx.measureText("0").width) return estimateEm;
      return (text) => ctx.measureText(text).width / 100;
    } catch { return estimateEm; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontsReady]);

  useEffect(() => {
    if (batch || !id) return;
    listBatches(1, { id })
      .then((rows) => { const found = rows.find((b) => b.id === id); found ? setBatch(found) : setError(t("labels.notFound")); })
      .catch((e) => setError(errorText(t, e, "batches.loadFailed")));
  }, [batch, id, t]);

  if (!entitlements.loaded) return null;
  if (!can(entitlements, "export.labels")) return <ProLocked feature="export.labels" />;

  const size = sizeKey === "custom" ? customSize(custom.w, custom.h) : LABEL_SIZES[sizeKey];
  const sheet = size ? perSheet(size) : null;
  const count = Math.min(Math.max(1, Number(copies) || 1), MAX_COPIES);
  const label = batch ? labelFields(batch, { t, lot, order }) : null;
  const roll = batch && size?.roll ? compactLayout(batch, { t, lot, order }, size, em) : null;
  // Type scaled so every line fits the label; mm keeps it true to the printout.
  const type = size && label && !size.roll ? typeSizes(size, label.fields.length) : { name: 5, line: 3 };
  const qrSize = qr && size ? qrMm(size) : 0;

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="no-print">
        <RoomHeader name={t("labels.title")} className="!mb-4" />
        {!id && <p className="mb-6" style={{ color: COLORS.inkSoft }}>{t("labels.pick")}</p>}
        {code && <p className="mb-4 text-sm" style={{ color: COLORS.inkSoft }} data-label-qr-note>{t("labels.qrNote")}</p>}
        {error && <p role="alert" style={{ color: COLORS.danger }}>{error}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <fieldset>
            <legend className="text-sm mb-2" style={{ color: COLORS.ink }}>{t("labels.size")}</legend>
            <div role="group" aria-label={t("labels.size")} onKeyDown={onChoiceKeys} className="flex flex-wrap gap-2">
              {[...Object.keys(LABEL_SIZES), "custom"].map((k) => (
                <button key={k} type="button" aria-pressed={sizeKey === k} onClick={() => setSizeKey(k)}
                  className="px-3 text-[13px] rounded border min-h-[44px]"
                  style={choice(sizeKey === k)}>
                  {k === "custom" ? t("labels.custom") : LABEL_SIZES[k].roll ? t("labels.d30") : t("labels.mm", { w: LABEL_SIZES[k].w, h: LABEL_SIZES[k].h })}
                </button>
              ))}
            </div>
            {sizeKey === "custom" && (
              <div className="flex gap-2 mt-2 items-center text-sm" style={{ color: COLORS.inkSoft }}>
                <label className="flex items-center gap-1">{t("labels.width")}
                  <input type="number" inputMode="decimal" value={custom.w} onChange={(e) => setCustom((c) => ({ ...c, w: e.target.value }))} className="w-20 px-2 py-1 rounded font-mono" style={inputStyle} /></label>
                <label className="flex items-center gap-1">{t("labels.height")}
                  <input type="number" inputMode="decimal" value={custom.h} onChange={(e) => setCustom((c) => ({ ...c, h: e.target.value }))} className="w-20 px-2 py-1 rounded font-mono" style={inputStyle} /></label>
              </div>
            )}
            <p role="status" className="text-xs mt-2" style={{ color: size ? COLORS.inkSoft : COLORS.danger }}>
              {size ? (size.roll ? t("labels.perRoll") : t("labels.perSheet", { count: sheet.total })) : t("labels.badSize", { min: LABEL_LIMITS.min, maxW: LABEL_LIMITS.maxW, maxH: LABEL_LIMITS.maxH })}
            </p>
          </fieldset>
          <div className="grid gap-3 content-start">
            <label className="text-sm" style={{ color: COLORS.ink }}>{t("bench.label.lot")}
              <input value={lot ?? batch?.lot ?? ""} maxLength={60} onChange={(e) => setLot(e.target.value)} className="block mt-1 w-full px-3 py-2 rounded font-mono" style={inputStyle} /></label>
            <label className="text-sm" style={{ color: COLORS.ink }}>{t("labels.copies")}
              <input type="number" min="1" max={MAX_COPIES} value={copies} onChange={(e) => setCopies(e.target.value)} className="block mt-1 w-24 px-3 py-2 rounded font-mono" style={inputStyle} /></label>
          </div>
        </div>
        <button type="button" disabled={!label || !size} onClick={() => window.print()}
          className="mb-6 px-5 py-2 rounded font-semibold disabled:opacity-50" style={{ background: COLORS.amber, color: COLORS.onAmber }}>
          {t("cards.print")}
        </button>
      </div>

      {label && size && (
        <div className={`label-sheet${size.roll ? " label-roll" : ""}`} dir={dir}>
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="print-label" style={{ width: `${size.w}mm`, height: `${size.h}mm` }}>
              {roll ? (
                <>
                  {roll.nameLines.map((line, n) => (
                    <p key={n} className="print-label-name" style={{ fontSize: `${roll.nameSize}mm` }}>{line}</p>
                  ))}
                  {roll.rows.map((row, r) => (
                    <p key={r} className="print-label-line" style={{ fontSize: `${row.size}mm` }}>
                      {row.segments.map((seg, j) => <span key={j} dir="ltr">{seg}</span>)}
                    </p>
                  ))}
                </>
              ) : (
                <div className="flex gap-[2mm] min-h-0 flex-1">
                  <div className="flex-1 min-w-0">
                    <p className="print-label-name" style={{ fontSize: `${type.name}mm` }}>{label.name}</p>
                    <dl style={{ fontSize: `${type.line}mm` }}>
                      {label.fields.map(([k, v]) => (
                        <div key={k} className="print-label-row"><dt>{k}</dt><dd dir="ltr">{v}</dd></div>
                      ))}
                    </dl>
                  </div>
                  {qrSize > 0 && (
                    <svg data-label-qr viewBox={`0 0 ${qr.size} ${qr.size}`} width={`${qrSize}mm`} height={`${qrSize}mm`} className="flex-none self-end"
                      role="img" aria-label={t("labels.qr")} shapeRendering="crispEdges">
                      <rect width={qr.size} height={qr.size} fill="#fff" />
                      <path d={qr.d} fill="#000" />
                    </svg>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
