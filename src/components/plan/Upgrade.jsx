import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { useI18n } from "../../i18n/I18nProvider";
import { COLORS, choiceCell } from "../../lib/theme";
import { onChoiceKeys } from "../kx/choiceKeys";
import { useEntitlements } from "../../lib/useEntitlements";
import { FALLBACK, limit } from "../../lib/entitlements";
import { COMPARE_ROWS, PRICES, compareCell, activeOffer, offerText, priceCurrency, priceText, yearlyPerMonth, yearlySavingPct } from "../../lib/plansConfig";
import { useProfile } from "../../lib/useProfile";
import { startTrial } from "../../lib/benchApi";
import Sheet from "../kx/Sheet";

// The upgrade sheet (Bench SaaS): Free vs Pro, monthly or yearly, and the
// 14-day trial. Any screen opens it with useUpgrade().open(reason), where
// reason ("blend" | "cost" | "reminders" | null) picks the
// headline (`state` is what is open, for the Bench tour to put back). No payment is taken: the trial is the only way in for now.
const CLOSED = { open: false, reason: null };
const UpgradeContext = createContext({ open: () => {}, close: () => {}, state: CLOSED });
// The same open and close, plus peek() for what is open now, in a value that never
// changes: a screen that only opens the sheet does not re-render when it opens (M6).
const UpgradeActions = createContext({ open: () => {}, close: () => {}, peek: () => CLOSED });

export const useUpgrade = () => useContext(UpgradeContext);
export const useUpgradeActions = () => useContext(UpgradeActions);

export function UpgradeProvider({ children }) {
  const [state, setState] = useState({ open: false, reason: null });
  const open = useCallback((reason = null) => setState({ open: true, reason }), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const now = useRef(state);
  now.current = state;
  // One value per state (motion M6: a new object on every render re-rendered every reader of the context when the sheet opened).
  const value = useMemo(() => ({ open, close, state }), [open, close, state]);
  const actions = useMemo(() => ({ open, close, peek: () => now.current }), [open, close]);
  return (
    <UpgradeActions.Provider value={actions}>
      <UpgradeContext.Provider value={value}>
        {children}
        <UpgradeSheet open={state.open} reason={state.reason} onClose={close} />
      </UpgradeContext.Provider>
    </UpgradeActions.Provider>
  );
}

export const isPro = (entitlements) => entitlements?.plan === "pro";

/** "Free · Upgrade" or "Pro", in the header; opens the sheet. */
export function PlanBadge() {
  const { t } = useI18n();
  const entitlements = useEntitlements();
  const { open } = useUpgrade();
  if (!entitlements.loaded || entitlements.failed) return null;
  const pro = isPro(entitlements);
  return (
    <button type="button" onClick={() => open(null)} data-plan={pro ? "pro" : "free"}
      className="inline-flex items-center min-h-[44px] px-3 text-caption font-medium rounded"
      style={pro
        ? { border: `1px solid ${COLORS.actionText}`, color: COLORS.actionText, background: "transparent" }
        : { border: `1px solid ${COLORS.actionText}`, color: COLORS.onAmber, background: COLORS.amber }}>
      {t(pro ? "upgrade.badgePro" : "upgrade.badgeFree")}
    </button>
  );
}

const HEADLINES = { blend: "upgrade.why.blend", cost: "upgrade.why.cost", reminders: "upgrade.why.reminders" };

/**
 * Starts the 14-day Pro trial and refreshes the plan. `start()` resolves to
 * true once Pro is on; `message` says why not (used, already Pro, failed).
 * Shared by the upgrade sheet and the Journal's locked card.
 */
export function useStartTrial() {
  const { t } = useI18n();
  const entitlements = useEntitlements();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function start() {
    setBusy(true); setMessage("");
    try {
      await startTrial();
      await entitlements.refresh();
      setMessage(t("plan.trial.startedNow"));
      return true;
    } catch (e) {
      setMessage(e.code === "trial_used" ? t("plan.trial.used") : e.code === "already_pro" ? t("plan.trial.alreadyPro") : t("upgrade.trialFailed"));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { start, busy, message };
}

function UpgradeSheet({ open, reason, onClose }) {
  const { t, locale } = useI18n();
  const entitlements = useEntitlements();
  const [billing, setBilling] = useState("yearly");
  const { profile } = useProfile();
  const cur = priceCurrency({ locale, currency: profile?.currency });
  const offer = activeOffer(cur);
  const pro = isPro(entitlements);
  const yearly = billing === "yearly";

  // Free's limits are Free's (limit() with no plan), whatever plan the viewer is on.
  const freeLimits = { batches: FALLBACK.batchCap, ingredients: limit(undefined, "ingredients"), journal: limit(undefined, "journalBatches") };
  const cell = (v) => compareCell(v, t, freeLimits);

  const { start, busy, message } = useStartTrial();
  const trial = () => start().then((ok) => ok && onClose());

  const headline = reason && HEADLINES[reason] ? t(HEADLINES[reason]) : t("upgrade.lead");
  const yearlyText = t("upgrade.billedYearly", { price: priceText(yearlyPerMonth(cur), locale, cur) });
  const toggle = choiceCell;

  return (
    <Sheet open={open} onClose={onClose} title={t("upgrade.title")} closeLabel={t("upgrade.close")} wide tourKey="upgrade" keepMounted>
      <div className="flex flex-col gap-5">
        <div>
          <p className="font-serif text-title-m leading-tight" style={{ textWrap: "balance" }}>{headline}</p>
          {headline !== t("upgrade.lead") && <p className="mt-2 text-sm" style={{ color: COLORS.inkSoft }}>{t("upgrade.lead")}</p>}
        </div>
        <div role="group" aria-label={t("upgrade.billing")} onKeyDown={onChoiceKeys} className="self-start inline-flex rounded" style={{ border: `1px solid ${COLORS.ink}` }}>
          <button type="button" aria-pressed={!yearly} onClick={() => setBilling("monthly")} className="min-h-[44px] px-4 text-sm" style={toggle(!yearly)}>{t("upgrade.monthly")}</button>
          <button type="button" aria-pressed={yearly} onClick={() => setBilling("yearly")} className="min-h-[44px] px-4 text-sm" style={toggle(yearly)}>{t("upgrade.yearly")} · {t("upgrade.saveYear", { pct: yearlySavingPct(cur) })}</button>
        </div>

        {/* Under 640 px each row stacks: the feature on its own line, Free and
            Pro side by side under it (F20). Grid display drops table semantics
            in some browsers, so the roles are stated. */}
        <table role="table" className="w-full text-sm border-collapse max-sm:block" style={{ border: `1px solid ${COLORS.ink}` }}>
          <caption className="sr-only">{t("upgrade.compare")}</caption>
          <thead role="rowgroup" className="max-sm:block">
            <tr role="row" className="max-sm:grid max-sm:grid-cols-2">
              <th role="columnheader" scope="col" className="max-sm:hidden p-3 text-start align-bottom text-micro uppercase tracking-[0.15em] rtl:tracking-normal font-normal" style={{ color: COLORS.dim }}>{t("upgrade.feature")}</th>
              <th role="columnheader" scope="col" className="p-3 text-start align-top font-normal max-sm:!border-s-0" style={{ borderInlineStart: `1px solid ${COLORS.line}` }}>
                <span className="block text-caption font-semibold">{t("plan.names.free")}</span>
                <span dir="ltr" className="block mt-1 text-figure-s leading-none tabular-nums text-start">{priceText(0, locale, cur)}</span>
              </th>
              <th role="columnheader" scope="col" className="p-3 text-start align-top font-normal" style={{ background: COLORS.sand, borderInlineStart: `2px solid ${COLORS.amber}` }}>
                <span className="block text-caption font-semibold" style={{ color: COLORS.actionText }}>{t("plan.names.pro")}</span>
                <span className="mt-1 flex flex-wrap items-baseline gap-1">
                  <span dir="ltr" className="text-figure-s leading-none tabular-nums">{priceText(yearly ? PRICES[cur].yearly : PRICES[cur].monthly, locale, cur)}</span>
                  <span className="text-xs" style={{ color: COLORS.dim }}>{t(yearly ? "upgrade.perYear" : "upgrade.perMonth")}</span>
                </span>
                {yearly && <span className="block mt-1 text-micro" style={{ color: COLORS.dim }}>{yearlyText}</span>}
                {offer && <span className="block mt-1.5 text-micro font-medium" style={{ color: COLORS.actionText }} data-offer={offer.id}>{offerText(offer, t, locale, cur)}</span>}
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="max-sm:block">
            {COMPARE_ROWS.map((row) => {
              const free = cell(row.free);
              return (
                <tr key={row.key} role="row" className="max-sm:grid max-sm:grid-cols-2" style={{ borderTop: `1px solid ${COLORS.line}` }}>
                  <th role="rowheader" scope="row" className="px-3 py-2.5 max-sm:pb-1 max-sm:col-span-2 text-start font-normal">{t(`upgrade.rows.${row.key}`)}</th>
                  <td role="cell" className="px-3 py-2.5 max-sm:pt-1 max-sm:!border-s-0" style={{ borderInlineStart: `1px solid ${COLORS.line}`, color: row.free === "no" ? COLORS.dim : COLORS.ink }}>{free}</td>
                  <td role="cell" className="px-3 py-2.5 max-sm:pt-1 font-medium" style={{ background: COLORS.sand, borderInlineStart: `2px solid ${COLORS.amber}` }}>{cell(row.pro)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* The action stays in the sheet's foot while the table scrolls (F20). */}
        <div className="sticky bottom-0 -mx-5 -mb-5 px-5 pt-3 pb-5 flex flex-col gap-2" style={{ background: COLORS.paper, borderTop: `1px solid ${COLORS.line}` }} data-upgrade-foot>
          {!pro && (
            <p className="sm:hidden flex items-baseline justify-center gap-1 text-sm" style={{ color: COLORS.inkSoft }}>
              <span className="font-semibold" style={{ color: COLORS.actionText }}>{t("plan.names.pro")}</span>
              <span dir="ltr" className="tabular-nums font-medium" style={{ color: COLORS.ink }}>{priceText(yearly ? PRICES[cur].yearly : PRICES[cur].monthly, locale, cur)}</span>
              <span>{t(yearly ? "upgrade.perYear" : "upgrade.perMonth")}</span>
            </p>
          )}
          <button type="button" onClick={trial} disabled={pro || busy || entitlements.trial?.used}
            className="min-h-[52px] px-6 text-base font-medium rounded disabled:opacity-60"
            style={{ background: pro ? "transparent" : COLORS.amber, color: pro ? COLORS.ink : COLORS.onAmber, border: `1px solid ${pro ? COLORS.ink : COLORS.amber}` }}>
            {pro ? t("upgrade.current") : entitlements.trial?.used ? t("plan.trial.used") : busy ? t("upgrade.starting") : t("plan.trial.start")}
          </button>
          <p role="status" className="text-sm text-center empty:hidden" style={{ color: COLORS.inkSoft }}>{message}</p>
          <p className="text-xs text-center" style={{ color: COLORS.dim }}>{t("plan.trial.terms")}</p>
        </div>
      </div>
    </Sheet>
  );
}
