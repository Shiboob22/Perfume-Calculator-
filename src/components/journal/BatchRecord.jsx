import React, { useState } from "react";
import { Link } from "../../motion";
import { COLORS } from "../../lib/theme";
import { useI18n } from "../../i18n/I18nProvider";
import { errorText } from "../../i18n/errorText";
import { useEntitlements } from "../../lib/useEntitlements";
import { can } from "../../lib/entitlements";
import { deleteBatch } from "../../lib/fragranceApi";
import { downloadBatchCard } from "../../lib/batchCard";
import { actualStrength, batchEconomics, batchYield, fmt2, shownTotal, sizePrices } from "../../lib/calc";
import { COST_DEFAULTS } from "../../lib/plansConfig";
import { useProfile } from "../../lib/useProfile";
import { makeAgainHref } from "../../lib/oilHistory";
import { currencyLabel } from "../../lib/currencies";
import BatchEdit from "../BatchEdit";
import SharePanel from "../SharePanel";
import JournalSection from "./JournalSection";
import BatchJournal from "./BatchJournal";
import { actionLink } from "../kx/links";

// The batch's record inside the Journal room (J5), so the bottle has one
// home: what was poured, the notes written at the bench, and every action
// the batch records page has: edit, make again, batch card, label, share,
// delete. The components are the same ones that page uses.
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

export default function BatchRecord({ b, onChange, onDeleted, promised = 0, readyOn = "", recipeName = "", canNote = true, fold = false }) {
  const { t, locale } = useI18n();
  const entitlements = useEntitlements();
  const [confirming, setConfirming] = useState(false);
  const [editNonce, setEditNonce] = useState(0); // "Add prices…" opens Edit on the first price field (0051)
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const prefix = locale === "ar" ? "/ar" : "";
  const { profile } = useProfile();
  const econ = batchEconomics(b);
  const money = (v) => `${fmt2(v)}${b.currency ? ` ${currencyLabel(b.currency, locale)}` : ""}`;
  const marginPct = profile?.margin_pct ?? COST_DEFAULTS.margin;
  const sizes = can(entitlements, "calculator.advanced") ? sizePrices(b, marginPct) : null;
  const g = t("units.g");
  const ml = t("units.ml");
  const rows = [
    [t("batches.oil"), `${r2(b.oil_g)} ${g}`, `${r2(b.oil_ml)} ${ml}`],
    [t("batches.ethanol"), `${r2(b.ethanol_g)} ${g}`, `${r2(b.ethanol_ml)} ${ml}`],
    [t("batches.total"), `${fmt2(shownTotal(Number(b.oil_g), Number(b.ethanol_g)))} ${g}`, null],
    econ ? [t("batches.costPerBottle"), money(econ.perBottle), null] : null,
    econ && econ.breakEvenPerBottle != null ? [t("batches.breakEven"), money(econ.breakEvenPerBottle), null] : null,
    econ && econ.overhead ? [t("batches.overhead"), money(econ.overhead), null] : null,
    econ && econ.wastagePct ? [t("batches.wastage"), `${fmt2(econ.wastagePct)}%`, null] : null,
    econ && econ.profit != null ? [t(econ.profit < 0 ? "batches.loss" : "batches.profit"), money(Math.abs(econ.profit)), `${fmt2(econ.marginPct)}%`] : null,
  ].filter(Boolean);
  const yld = batchYield(b);
  const yieldKey = !yld ? null : yld.lossPct == null ? "only" : yld.lossPct > 0 ? "less" : yld.lossPct < 0 ? "more" : "same";
  const link = actionLink;

  // A note written here joins the record's own log. One check-in answers one
  // milestone, so a second answer to the same schedule point replaces the first
  // (the same rule the retired Batch history page kept).
  function onLogged(_id, checkin, meta = {}) {
    const rest = (b.batch_checkins ?? []).filter((c) => c.id !== checkin.id
      && !(checkin.scheduled_day != null && c.scheduled_day === checkin.scheduled_day));
    onChange({ id: b.id, batch_checkins: [...rest, checkin] });
    setStatus(meta.queued ? t("journal.queued") : checkin.skipped ? t("journal.skipped") : t("journal.saved"));
  }

  function onLoggedRemoved(_id, cid) {
    onChange({ id: b.id, batch_checkins: (b.batch_checkins ?? []).filter((c) => c.id !== cid) });
    setStatus(t("journal.removed"));
  }

  async function remove() {
    setConfirming(false);
    try {
      await deleteBatch(b.id);
      onDeleted(b.id);
    } catch (e) {
      setError(errorText(t, e, "batches.deleteFailed"));
    }
  }

  return (
    <JournalSection name="record" id="journal-record" title={t("journal.page.record.title")} fold={fold} className="mt-7 pt-5" style={{ borderTop: `1px solid ${COLORS.line}` }}>
      {promised > 0 && (
        <p data-promised className="mt-2 text-sm font-medium" style={{ color: COLORS.actionText }}>
          {t("journal.page.record.promised", { count: promised, date: readyOn })}
        </p>
      )}
      <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3">
        {rows.map(([label, value, sub]) => (
          <div key={label}>
            <dt className="text-xs" style={{ color: COLORS.inkSoft }}>{label}</dt>
            <dd dir="ltr" className="font-mono text-sm text-start rtl:text-end">
              {value}{sub && <span className="ms-1.5 text-xs" style={{ color: COLORS.inkSoft }}>{sub}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {can(entitlements, "calculator.advanced") && !econ && (
        <p className="mt-2">
          <button type="button" data-add-prices className={actionLink} style={{ color: COLORS.actionText }}
            onClick={() => setEditNonce((n) => n + 1)}>{t("batches.addPrices")}</button>
        </p>
      )}
      {sizes && (
        <div data-size-prices className="mt-4">
          <table className="w-full max-w-md text-sm">
            <caption className="text-start text-xs pb-1" style={{ color: COLORS.inkSoft }}>{t("batches.sizePrices.title", { margin: marginPct })}</caption>
            <thead>
              <tr className="text-xs" style={{ color: COLORS.inkSoft }}>
                <th scope="col" className="text-start font-normal">{t("batches.sizePrices.size")}</th>
                <th scope="col" className="text-end font-normal">{t("batches.sizePrices.cost")}</th>
                <th scope="col" className="text-end font-normal">{t("batches.sizePrices.price")}</th>
              </tr>
            </thead>
            <tbody>
              {sizes.map((s) => (
                <tr key={s.ml} className="border-t" style={{ borderColor: COLORS.line }}>
                  <th scope="row" className="py-1.5 text-start font-mono font-normal"><span dir="ltr">{s.ml} {ml}</span></th>
                  <td className="py-1.5 text-end font-mono"><span dir="ltr">{money(s.cost)}</span></td>
                  <td className="py-1.5 text-end font-mono font-medium" style={{ color: COLORS.ink }}><span dir="ltr">{money(s.retail)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-xs" style={{ color: COLORS.inkSoft }}>{t("batches.sizePrices.note")}</p>
        </div>
      )}
      {yld && (
        <p data-yield className="mt-2 text-sm">
          {t(`journal.page.record.yield.${yieldKey}`, { yield: fmt2(yld.yieldMl), made: fmt2(yld.madeMl ?? 0), pct: fmt2(Math.abs(yld.lossPct ?? 0)), ml })}
        </p>
      )}
      {(b.lot || b.oil_type || b.blended_by) && (
        <p className="mt-2 text-xs" style={{ color: COLORS.inkSoft }}>
          {b.lot && <span className="me-4">{t("batches.lot", { lot: b.lot })}</span>}
          {b.oil_type && <span className="me-4">{b.oil_type}</span>}
          {b.blended_by && <span>{t("batches.by", { name: b.blended_by })}</span>}
        </p>
      )}
      {actualStrength(b) !== null && (
        <p data-actual className="mt-2 text-xs" style={{ color: COLORS.ink }}>
          {t(`batches.actualPour.${actualStrength(b).basisKnown ? actualStrength(b).basis : "assumed"}`, { oil: r2(b.actual_oil_g), ethanol: r2(b.actual_ethanol_g), pct: r2(actualStrength(b).pct), target: b.concentration_pct })}
        </p>
      )}
      {recipeName && <p data-recipe className="mt-2 text-xs" style={{ color: COLORS.inkSoft }}>{t("batches.recipe", { label: recipeName })}</p>}
      {b.notes && <p dir="auto" className="mt-2 text-sm italic" style={{ color: COLORS.inkSoft }}>{b.notes}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
        <BatchEdit batch={b} onSaved={(id, row) => onChange({ id, ...row })} onStatus={setStatus} focusField="price_per_gram" openNonce={editNonce} />
        <Link to={`${prefix}${makeAgainHref(b)}`} className={link} style={{ color: COLORS.actionText }}>{t("batches.again")}</Link>
        <button type="button" className={link} style={{ color: COLORS.actionText }}
          onClick={() => downloadBatchCard(b, { t, locale }).catch((e) => setError(t("batchCard.failed", { error: errorText(t, e) })))}>
          {t("batches.exportCard")}
        </button>
        {can(entitlements, "export.labels") && (
          <Link to={`${prefix}/app/labels?batch=${b.id}`} state={{ batch: b }} className={link} style={{ color: COLORS.actionText }}>{t("labels.open")}</Link>
        )}
        {confirming ? (
          <span className="inline-flex items-center gap-3 text-sm">
            <span>{t("batches.confirmDelete")}</span>
            <button type="button" autoFocus onClick={remove} className={link} style={{ color: COLORS.danger }}>{t("batches.delete")}</button>
            <button type="button" onClick={() => setConfirming(false)} className={link} style={{ color: COLORS.inkSoft }}>{t("batches.keep")}</button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className={link} style={{ color: COLORS.inkSoft }}>{t("batches.delete")}</button>
        )}
      </div>
      <div className="mt-2">
        <SharePanel batch={b} onShared={(id, share) => onChange({ id, shared_recipes: share })} onStatus={setStatus} />
      </div>
      <p role="status" className="mt-2 text-sm empty:hidden" style={{ color: COLORS.actionText }}>{status}</p>
      {error && <p role="alert" className="mt-2 text-sm" style={{ color: COLORS.danger }}>{error}</p>}

      {/* Every check-in on the batch, and one at any day (the retired page's own journal). */}
      <JournalSection name="log" id="journal-log" title={t("journal.title")} fold={fold} className="mt-6 pt-4" style={{ borderTop: `1px solid ${COLORS.line}` }}>
        <BatchJournal batch={b} canAdd={canNote} showTitle={false} onDone={onLogged} onRemoved={onLoggedRemoved} />
      </JournalSection>
    </JournalSection>
  );
}
